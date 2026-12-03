#include "hash_table.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void test_separate_chaining_crud(void) {
    /* Bucket 0 collisions: 7 and 14 on cap=7 both map to index 0 */
    int init_vals[] = {7, 9};
    char *t_ins = structurax_hash_execute(init_vals, 2, NULL, HASH_IMPL_CHAINING, 7, HASH_OP_INSERT, 14, 140);
    assert(t_ins != NULL);
    assert(strstr(t_ins, "\"valid\":true") != NULL);
    assert(strstr(t_ins, "HASH_COMPUTE") != NULL);
    assert(strstr(t_ins, "COLLISION") != NULL);
    assert(strstr(t_ins, "ALLOCATE_CHAIN_NODE") != NULL);
    assert(strstr(t_ins, "\"key\":14,\"value\":140") != NULL);
    structurax_free_string(t_ins);

    /* Duplicate key guard in chaining */
    char *t_dup = structurax_hash_execute(NULL, 0, "M=0;C=7;B=0~7:70+14:140|2~9:90", HASH_IMPL_CHAINING, 7, HASH_OP_INSERT, 14, 999);
    assert(t_dup != NULL);
    assert(strstr(t_dup, "\"valid\":false") != NULL);
    assert(strstr(t_dup, "\"duplicate_key\"") != NULL);
    structurax_free_string(t_dup);

    /* Search hit and miss in chaining */
    char *t_hit = structurax_hash_execute(NULL, 0, "M=0;C=7;B=0~7:70+14:140", HASH_IMPL_CHAINING, 7, HASH_OP_SEARCH, 14, 0);
    assert(t_hit != NULL);
    assert(strstr(t_hit, "\"found\":true") != NULL);
    structurax_free_string(t_hit);

    char *t_miss = structurax_hash_execute(NULL, 0, "M=0;C=7;B=0~7:70+14:140", HASH_IMPL_CHAINING, 7, HASH_OP_SEARCH, 21, 0);
    assert(t_miss != NULL);
    assert(strstr(t_miss, "\"valid\":false") != NULL);
    assert(strstr(t_miss, "\"found\":false") != NULL);
    structurax_free_string(t_miss);

    /* Delete unlinks from chain cleanly */
    char *t_del = structurax_hash_execute(NULL, 0, "M=0;C=7;B=0~7:70+14:140|2~9:90", HASH_IMPL_CHAINING, 7, HASH_OP_DELETE, 7, 0);
    assert(t_del != NULL);
    assert(strstr(t_del, "\"valid\":true") != NULL);
    assert(strstr(t_del, "UNLINK_CHAIN_NODE") != NULL);
    assert(strstr(t_del, "\"size\":2") != NULL);
    structurax_free_string(t_del);
}

static void test_linear_probing_tombstone_wrap_full(void) {
    /* Cap=5, slot 4 occupied (key 9), slot 0 occupied (key 5), insert 14 -> h1=4 -> wraps to slot 1! */
    char *t_wrap = structurax_hash_execute(NULL, 0, "M=1;C=5;S=O:5:5,E,E,E,O:9:9", HASH_IMPL_LINEAR, 5, HASH_OP_INSERT, 14, 14);
    assert(t_wrap != NULL);
    assert(strstr(t_wrap, "\"valid\":true") != NULL);
    assert(strstr(t_wrap, "\"final_index\":1") != NULL);
    assert(strstr(t_wrap, "\"wrapped\":true") != NULL);
    structurax_free_string(t_wrap);

    /* Delete middle element of probe chain -> marks TOMBSTONE, Search must still find later probe element */
    char *t_del = structurax_hash_execute(NULL, 0, "M=1;C=5;S=O:5:5,O:10:10,E,E,E", HASH_IMPL_LINEAR, 5, HASH_OP_DELETE, 5, 0);
    assert(t_del != NULL);
    assert(strstr(t_del, "MARK_TOMBSTONE") != NULL);
    assert(strstr(t_del, "\"tombstones\":1") != NULL);
    structurax_free_string(t_del);

    char *t_srch = structurax_hash_execute(NULL, 0, "M=1;C=5;S=T,O:10:10,E,E,E", HASH_IMPL_LINEAR, 5, HASH_OP_SEARCH, 10, 0);
    assert(t_srch != NULL);
    assert(strstr(t_srch, "\"found\":true") != NULL);
    assert(strstr(t_srch, "\"final_index\":1") != NULL);
    structurax_free_string(t_srch);

    /* Insert reuses tombstone slot 0 */
    char *t_reuse = structurax_hash_execute(NULL, 0, "M=1;C=5;S=T,O:10:10,E,E,E", HASH_IMPL_LINEAR, 5, HASH_OP_INSERT, 15, 15);
    assert(t_reuse != NULL);
    assert(strstr(t_reuse, "\"valid\":true") != NULL);
    assert(strstr(t_reuse, "\"from_tombstone\":true") != NULL);
    assert(strstr(t_reuse, "\"final_index\":0") != NULL);
    assert(strstr(t_reuse, "\"tombstones\":0") != NULL);
    structurax_free_string(t_reuse);

    /* Full table overflow guard */
    char *t_full = structurax_hash_execute(NULL, 0, "M=1;C=5;S=O:0:0,O:1:1,O:2:2,O:3:3,O:4:4", HASH_IMPL_LINEAR, 5, HASH_OP_INSERT, 9, 9);
    assert(t_full != NULL);
    assert(strstr(t_full, "\"valid\":false") != NULL);
    assert(strstr(t_full, "\"table_full\"") != NULL);
    structurax_free_string(t_full);

    /* Empty table delete guard */
    char *t_emp = structurax_hash_execute(NULL, 0, NULL, HASH_IMPL_LINEAR, 5, HASH_OP_DELETE, 9, 0);
    assert(t_emp != NULL);
    assert(strstr(t_emp, "\"empty_table\"") != NULL);
    structurax_free_string(t_emp);
}

static void test_quadratic_double_and_rehash(void) {
    /* Quadratic Probing on cap=7: h1=0 occupied, i=1->1 occupied, i=2->4! */
    char *t_quad = structurax_hash_execute(NULL, 0, "M=2;C=7;S=O:7:7,O:1:1,E,E,E,E,E", HASH_IMPL_QUADRATIC, 7, HASH_OP_INSERT, 14, 14);
    assert(t_quad != NULL);
    assert(strstr(t_quad, "\"valid\":true") != NULL);
    assert(strstr(t_quad, "\"final_index\":4") != NULL);
    assert(strstr(t_quad, "\"probe_sequence\":[0,1,4]") != NULL);
    structurax_free_string(t_quad);

    /* Double Hashing on cap=7 (R=5): key=14 -> h1=0, h2=5-(14%5)=1 -> 0, 1, 2 */
    /* key=10 -> h1=3 (mod 7), h2=5-(10%5)=5; if slot 3 occupied -> (3+5)%7 = 1 */
    char *t_dbl = structurax_hash_execute(NULL, 0, "M=3;C=7;S=E,E,E,O:3:3,E,E,E", HASH_IMPL_DOUBLE, 7, HASH_OP_INSERT, 10, 10);
    assert(t_dbl != NULL);
    assert(strstr(t_dbl, "\"valid\":true") != NULL);
    assert(strstr(t_dbl, "\"hash2\":5") != NULL);
    assert(strstr(t_dbl, "\"final_index\":1") != NULL);
    assert(strstr(t_dbl, "\"probe_sequence\":[3,1]") != NULL);
    structurax_free_string(t_dbl);

    /* Rehash expands cap=5 (with tombstone) -> cap=11, tombstones=0 */
    char *t_reh = structurax_hash_execute(NULL, 0, "M=1;C=5;S=O:5:5,T,O:7:7,E,E", HASH_IMPL_LINEAR, 5, HASH_OP_REHASH, 0, 0);
    assert(t_reh != NULL);
    assert(strstr(t_reh, "\"valid\":true") != NULL);
    assert(strstr(t_reh, "REHASH_MOVE") != NULL);
    assert(strstr(t_reh, "\"capacity\":11") != NULL);
    assert(strstr(t_reh, "\"tombstones\":0") != NULL);
    structurax_free_string(t_reh);
}

int main(void) {
    test_separate_chaining_crud();
    test_linear_probing_tombstone_wrap_full();
    test_quadratic_double_and_rehash();
    printf("All hashing C11 engine tests passed!\n");
    return 0;
}
