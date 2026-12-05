from __future__ import annotations

import asyncio
import email.utils
import json
import logging
import math
import random
import re
import time
from typing import Any

import httpx
from google import genai
from google.genai import errors, types

from app.core.config import settings
from app.schemas.ai_tutor import TutorChatRequest

logger = logging.getLogger("structurax")
_RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}
_REQUEST_METADATA_HEADERS = {
    "x-goog-request-id",
    "x-request-id",
    "request-id",
    "x-cloud-trace-context",
}

TOPIC_KNOWLEDGE: dict[str, str] = {
    "memory-allocation": (
        "Memory Allocation: static/dynamic memory, stack, heap, pointers, malloc, "
        "calloc, realloc, free, memory leaks, dangling pointers."
    ),
    "static-dynamic-memory": (
        "Memory Allocation: static/dynamic memory, stack, heap, pointers, malloc, "
        "calloc, realloc, free, memory leaks, dangling pointers."
    ),
    "singly-linked-list": (
        "Singly Linked List: node data/next pointers, insertion, deletion, traversal, "
        "searching, reversal."
    ),
    "doubly-linked-list": (
        "Doubly Linked List: previous/next pointers, insertion, deletion, "
        "forward/backward traversal."
    ),
    "circular-linked-list": (
        "Circular Linked List: circular links, head/tail, insertion, deletion, traversal."
    ),
    "polynomial-applications": (
        "Polynomial Applications: sparse term representation, linked-list operations, "
        "addition, subtraction."
    ),
    "stack-operations": "Stacks: LIFO, push, pop, peek, expression conversion/evaluation.",
    "queues": "Queues: linear/circular/linked/deque/priority queue behavior and operations.",
    "trees": "Trees: binary trees, BST insertion/search/deletion and traversals.",
    "heaps": "Heaps: min/max heap, heapify, insertion, extraction, heap sort.",
    "advanced-trees": "Advanced Trees: AVL, B-Tree, B+ Tree, Splay Tree, and Trie.",
    "graph-traversals": (
        "Graphs: representations, BFS, DFS, cycles, connected components, Dijkstra."
    ),
    "hashing": (
        "Hashing: hash functions, chaining, linear/quadratic/double probing, "
        "tombstones, load factor, rehashing."
    ),
}

STAGE_NAMES = {
    "concept": "Learn Concept",
    "animation": "Watch Animation",
    "try-it": "Try It",
    "prediction": "Predict",
    "debug": "Debug",
    "quiz": "Quiz",
    "tutor": "AI Tutor",
    "progress": "Progress",
}


class GeminiTutorService:
    def __init__(self, api_key: str | None = None, model: str | None = None) -> None:
        self.api_key = api_key if api_key is not None else settings.gemini_api_key
        self.model = model if model is not None else settings.gemini_model
        self._client: genai.Client | None = None

    def _get_client(self) -> genai.Client:
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured")
        if self._client is None:
            self._client = genai.Client(api_key=self.api_key)
        return self._client

    def _system_prompt(self, payload: TutorChatRequest) -> str:
        topic_context = TOPIC_KNOWLEDGE.get(
            payload.topic_id,
            f"Unknown topic ID {payload.topic_id}; stay within the current StructuraX syllabus.",
        )
        stage_name = STAGE_NAMES.get(payload.learning_stage, payload.learning_stage)
        operation = payload.selected_operation or "No specific operation selected"

        context_lines = [
            "You are the StructuraX patient beginner-level DSA tutor.",
            f"Topic and syllabus scope: {topic_context}",
            f"Current learning stage: {stage_name}",
            f"Selected operation: {operation}",
        ]
        if payload.execution_context:
            context_lines.append(
                "Available execution/animation context (may be partial; "
                "never invent missing steps): "
                + str(payload.execution_context)[:4000]
            )
        context_lines.extend(
            [
                "Explain simply, define technical terms on first use, and prefer small examples.",
                "Use step-by-step explanations and complexity only when relevant.",
                "Do not claim an operation ran or invent addresses/traces unless supplied above.",
                "Do not provide code-execution or database instructions. "
                "Keep answers focused and concise.",
            ]
        )
        return "\n".join(context_lines)

    async def chat(self, payload: TutorChatRequest) -> dict[str, Any]:
        if not self.api_key:
            return {
                "answer": (
                    "Live Gemini AI is unavailable because this backend is missing its Gemini API "
                    "key. You can continue with the Curated Offline Guide for this topic."
                ),
                "provider": "curated_offline",
                "model": None,
                "fallback_reason": "missing_api_key",
            }

        history = [
            types.Content(
                role="user" if item.role == "student" else "model",
                parts=[types.Part.from_text(text=item.content)],
            )
            for item in payload.history[-10:]
        ]
        history.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=payload.question)],
            )
        )

        try:
            client = self._get_client()
            request_config = types.GenerateContentConfig(
                system_instruction=self._system_prompt(payload),
                max_output_tokens=1200,
                http_options=types.HttpOptions(
                    timeout=int(settings.gemini_timeout_seconds * 1000),
                    retry_options=types.HttpRetryOptions(attempts=1),
                ),
            )
        except Exception as exc:
            self._log_provider_failure(
                {
                    "http_status": None,
                    "provider_status": type(exc).__name__,
                    "error_message": type(exc).__name__,
                    "quota": [],
                    "retry_delay_seconds": None,
                    "request_metadata": {},
                },
                attempt_number=0,
                scheduled_retry_delay=None,
                final_fallback_reason="provider_unavailable",
            )
            return self._fallback("provider_unavailable")

        max_attempts = settings.gemini_max_attempts
        for attempt_number in range(1, max_attempts + 1):
            try:
                response = await asyncio.wait_for(
                    asyncio.to_thread(
                        client.models.generate_content,
                        model=self.model,
                        contents=history,
                        config=request_config,
                    ),
                    timeout=settings.gemini_timeout_seconds + 2,
                )
                if self._is_incomplete_response(response):
                    self._log_provider_failure(
                        {
                            "http_status": None,
                            "provider_status": "MAX_TOKENS",
                            "error_category": "incomplete_response",
                            "error_message": "Gemini output reached max_output_tokens",
                            "quota": [],
                            "retry_delay_seconds": None,
                            "request_metadata": {},
                        },
                        attempt_number=attempt_number,
                        scheduled_retry_delay=None,
                        final_fallback_reason="incomplete_response",
                    )
                    return self._fallback("incomplete_response")
                answer = getattr(response, "text", None)
                if not answer or not answer.strip():
                    raise RuntimeError("Gemini returned an empty response")
                return {
                    "answer": answer.strip(),
                    "provider": "live_gemini",
                    "model": self.model,
                    "fallback_reason": None,
                }
            except TimeoutError:
                # wait_for cannot stop the worker thread, so another attempt could overlap it.
                self._log_provider_failure(
                    {
                        "http_status": None,
                        "provider_status": "CLIENT_TIMEOUT",
                        "error_category": "timeout",
                        "error_message": "Client-side timeout expired",
                        "quota": [],
                        "retry_delay_seconds": None,
                        "request_metadata": {},
                    },
                    attempt_number=attempt_number,
                    scheduled_retry_delay=None,
                    final_fallback_reason="timeout",
                )
                return self._fallback("timeout")
            except errors.APIError as exc:
                diagnostics = self._provider_error_details(exc, payload)
                reason = self._fallback_reason(exc)
                diagnostics["error_category"] = reason
                retry_delay = None
                if (
                    self._is_retryable_provider_error(exc)
                    and attempt_number < max_attempts
                ):
                    retry_delay = self._retry_delay(
                        retry_index=attempt_number - 1,
                        provider_delay=diagnostics["retry_delay_seconds"],
                    )
                final_reason = reason if retry_delay is None else None
                self._log_provider_failure(
                    diagnostics,
                    attempt_number=attempt_number,
                    scheduled_retry_delay=retry_delay,
                    final_fallback_reason=final_reason,
                )
                if retry_delay is None:
                    return self._fallback(reason)
                await asyncio.sleep(retry_delay)
            except (httpx.TimeoutException, httpx.NetworkError) as exc:
                reason = "timeout" if isinstance(exc, httpx.TimeoutException) else (
                    "provider_unavailable"
                )
                retry_delay = (
                    self._retry_delay(retry_index=attempt_number - 1)
                    if attempt_number < max_attempts
                    else None
                )
                final_reason = reason if retry_delay is None else None
                self._log_provider_failure(
                    {
                        "http_status": None,
                        "provider_status": type(exc).__name__,
                        "error_category": reason,
                        "error_message": type(exc).__name__,
                        "quota": [],
                        "retry_delay_seconds": None,
                        "request_metadata": {},
                    },
                    attempt_number=attempt_number,
                    scheduled_retry_delay=retry_delay,
                    final_fallback_reason=final_reason,
                )
                if retry_delay is None:
                    return self._fallback(reason)
                await asyncio.sleep(retry_delay)
            except Exception as exc:
                self._log_provider_failure(
                    {
                        "http_status": None,
                        "provider_status": type(exc).__name__,
                        "error_category": "provider_unavailable",
                        "error_message": type(exc).__name__,
                        "quota": [],
                        "retry_delay_seconds": None,
                        "request_metadata": {},
                    },
                    attempt_number=attempt_number,
                    scheduled_retry_delay=None,
                    final_fallback_reason="provider_unavailable",
                )
                return self._fallback("provider_unavailable")

        return self._fallback("provider_unavailable")

    def _provider_error_details(
        self,
        exc: errors.APIError,
        payload: TutorChatRequest,
    ) -> dict[str, Any]:
        response_details = exc.details
        if isinstance(response_details, dict):
            error_details = response_details.get("error", response_details)
        else:
            error_details = {}
        provider_message = (
            exc.message
            or (error_details.get("message") if isinstance(error_details, dict) else None)
            or "Provider request failed"
        )

        response = exc.response
        headers = getattr(response, "headers", {}) or {}
        normalized_headers = {
            str(name).lower(): str(value) for name, value in headers.items()
        }
        retry_delay = self._retry_info_delay(response_details)
        retry_after = normalized_headers.get("retry-after")
        if retry_after:
            parsed_retry_after = self._parse_retry_after(retry_after)
            if parsed_retry_after is not None:
                retry_delay = max(retry_delay or 0.0, parsed_retry_after)
        metadata = {
            name: normalized_headers[name]
            for name in sorted(_REQUEST_METADATA_HEADERS)
            if name in normalized_headers
        }

        return {
            "model_id": self.model,
            "http_status": exc.code,
            "provider_status": getattr(exc, "status", None)
            or (error_details.get("status") if isinstance(error_details, dict) else None),
            "error_message": self._redact_log_text(
                str(provider_message), payload, self.api_key
            ),
            "quota": self._quota_details(response_details),
            "retry_delay_seconds": retry_delay,
            "request_metadata": metadata,
        }

    def _log_provider_failure(
        self,
        diagnostics: dict[str, Any],
        *,
        attempt_number: int,
        scheduled_retry_delay: float | None,
        final_fallback_reason: str | None,
    ) -> None:
        diagnostics.setdefault(
            "error_category",
            final_fallback_reason or "transient_provider_error",
        )
        diagnostics.update(
            {
                "provider": "google_gemini",
                "model_id": self.model,
                "attempt_number": attempt_number,
                "retry_attempts_used": max(0, attempt_number - 1),
                "max_attempts": settings.gemini_max_attempts,
                "scheduled_retry_delay_seconds": scheduled_retry_delay,
                "final_fallback_reason": final_fallback_reason,
            }
        )
        logger.warning(
            "gemini_provider_error %s",
            json.dumps(diagnostics, sort_keys=True),
        )

    @staticmethod
    def _is_incomplete_response(response: Any) -> bool:
        candidates = getattr(response, "candidates", None)
        if not isinstance(candidates, list):
            return False
        return any(
            getattr(candidate, "finish_reason", None) == types.FinishReason.MAX_TOKENS
            for candidate in candidates
        )

    @staticmethod
    def _nested_dicts(value: Any) -> list[dict[str, Any]]:
        found: list[dict[str, Any]] = []
        if isinstance(value, dict):
            found.append(value)
            for nested in value.values():
                found.extend(GeminiTutorService._nested_dicts(nested))
        elif isinstance(value, list):
            for nested in value:
                found.extend(GeminiTutorService._nested_dicts(nested))
        return found

    @classmethod
    def _quota_details(cls, response_details: Any) -> list[dict[str, Any]]:
        quotas: list[dict[str, Any]] = []
        for detail in cls._nested_dicts(response_details):
            metric = detail.get("quotaMetric") or detail.get("quota_metric")
            limit = (
                detail.get("quotaValue")
                or detail.get("quotaLimit")
                or detail.get("quota_limit")
            )
            if metric is None and limit is None:
                continue
            quota: dict[str, Any] = {}
            if metric is not None:
                quota["metric"] = metric
            if limit is not None:
                quota["limit"] = limit
            quota_id = detail.get("quotaId") or detail.get("quota_id")
            if quota_id is not None:
                quota["quota_id"] = quota_id
            dimensions = detail.get("quotaDimensions") or detail.get("quota_dimensions")
            if dimensions is not None:
                quota["dimensions"] = dimensions
            if quota not in quotas:
                quotas.append(quota)
        return quotas

    @classmethod
    def _retry_info_delay(cls, response_details: Any) -> float | None:
        for detail in cls._nested_dicts(response_details):
            retry_delay = detail.get("retryDelay")
            if retry_delay is None:
                retry_delay = detail.get("retry_delay")
            if retry_delay is None:
                continue
            if isinstance(retry_delay, (int, float)):
                return max(0.0, float(retry_delay))
            if isinstance(retry_delay, str):
                matched = re.fullmatch(r"\s*(\d+(?:\.\d+)?)s\s*", retry_delay)
                if matched:
                    return max(0.0, float(matched.group(1)))
        return None

    @staticmethod
    def _parse_retry_after(value: str) -> float | None:
        try:
            return max(0.0, float(value))
        except ValueError:
            try:
                retry_time = email.utils.parsedate_to_datetime(value)
                return max(0.0, retry_time.timestamp() - time.time())
            except (TypeError, ValueError, OverflowError):
                return None

    @staticmethod
    def _redact_log_text(
        value: str, payload: TutorChatRequest, api_key: str | None
    ) -> str:
        redacted = value
        sensitive_values = [
            payload.question,
            payload.topic_id,
            payload.learning_stage,
            *(item.content for item in payload.history),
        ]
        if payload.selected_operation:
            sensitive_values.append(payload.selected_operation)
        if payload.execution_context:
            sensitive_values.append(str(payload.execution_context))
        for sensitive in sensitive_values:
            if len(sensitive) >= 4:
                redacted = redacted.replace(sensitive, "[redacted prompt]")
            for token in re.findall(r"\w+", sensitive):
                redacted = re.sub(
                    rf"(?<!\w){re.escape(token)}(?!\w)",
                    "[redacted prompt]",
                    redacted,
                    flags=re.IGNORECASE,
                )
        redacted = re.sub(r"AIza[0-9A-Za-z_-]{20,}", "[redacted key]", redacted)
        if api_key:
            redacted = redacted.replace(api_key, "[redacted key]")
        return redacted[:1000]

    @staticmethod
    def _is_retryable_provider_error(exc: errors.APIError) -> bool:
        return exc.code in _RETRYABLE_STATUS_CODES or (
            exc.code >= 500 and getattr(exc, "status", None) == "DEADLINE_EXCEEDED"
        )

    @staticmethod
    def _retry_delay(
        retry_index: int,
        provider_delay: float | None = None,
    ) -> float | None:
        maximum = settings.gemini_retry_max_seconds
        if provider_delay is not None:
            if provider_delay > maximum:
                return None
            jitter = random.uniform(0.0, min(max(provider_delay * 0.1, 0.1), 1.0))
            delay = provider_delay + jitter
        else:
            base_delay = min(
                maximum,
                settings.gemini_retry_base_seconds * math.pow(2, retry_index),
            )
            jitter = random.uniform(0.0, min(base_delay * 0.5, 1.0))
            delay = base_delay + jitter
        return delay if delay <= maximum else None

    @staticmethod
    def _fallback_reason(exc: errors.APIError) -> str:
        if exc.code == 429:
            return "rate_limit"
        if exc.code in (401, 403):
            return "authentication_error"
        details = exc.details
        text_details = str(details).lower()
        if any(
            marker in text_details
            for marker in ("api_key_invalid", "api key not valid", "invalid api key")
        ):
            return "authentication_error"
        model_error = "model" in text_details and any(
            phrase in text_details
            for phrase in ("not found", "unknown", "invalid", "not supported", "does not exist")
        )
        if exc.code == 404 or (exc.code == 400 and model_error):
            return "invalid_model_configuration"
        if exc.code >= 500:
            return "provider_unavailable"
        return "provider_request_error"

    @staticmethod
    def _fallback(reason: str) -> dict[str, Any]:
        messages = {
            "timeout": "Live Gemini AI timed out.",
            "rate_limit": "Live Gemini AI is temporarily rate-limited or has exceeded its quota.",
            "invalid_model_configuration": (
                "The configured Gemini model is invalid or is not enabled for this project."
            ),
            "authentication_error": (
                "Gemini rejected the backend credentials or project permissions."
            ),
            "provider_request_error": "Gemini rejected the provider request.",
            "provider_unavailable": "Live Gemini AI is temporarily unavailable.",
            "incomplete_response": (
                "Gemini returned an incomplete response. The partial answer was not shown."
            ),
        }
        return {
            "answer": (
                f"{messages.get(reason, messages['provider_unavailable'])} "
                "Continue with the Curated Offline Guide while provider "
                "access is unavailable."
            ),
            "provider": "curated_offline",
            "model": None,
            "fallback_reason": reason,
        }


gemini_tutor_service = GeminiTutorService()
