import re
import json
import time
import requests
from typing import Dict, Any, Tuple, Optional

class UniversalAIAdapter:
    """
    Adaptador Universal de Inteligencia Artificial para la Plataforma Académica COCID.
    Permite orquestar inferencia, detección de integridad académica y pruebas de conectividad
    en tiempo real para múltiples proveedores (Gemini, Groq, OpenRouter, OpenAI, Anthropic, Cohere,
    Ollama y endpoints genéricos compatibles con esquemas OpenAI).
    """

    DEFAULT_ENDPOINTS = {
        "gemini": "https://generativelanguage.googleapis.com",
        "openai": "https://api.openai.com/v1",
        "groq": "https://api.groq.com/openai/v1",
        "openrouter": "https://openrouter.ai/api/v1",
        "anthropic": "https://api.anthropic.com/v1",
        "cohere": "https://api.cohere.com/v2",
        "ollama": "http://localhost:11434/v1",
        "openai_compatible": "https://api.openai.com/v1"
    }

    DEFAULT_MODELS = {
        "gemini": "gemini-1.5-flash",
        "openai": "gpt-4o-mini",
        "groq": "llama-3.3-70b-versatile",
        "openrouter": "deepseek/deepseek-chat",
        "anthropic": "claude-3-5-sonnet-20241022",
        "cohere": "command-r-plus",
        "ollama": "llama3",
        "openai_compatible": "default-model"
    }

    @classmethod
    def normalize_provider(cls, provider: Optional[str]) -> str:
        if not provider:
            return "gemini"
        p = provider.strip().lower()
        if "gemini" in p or "google" in p:
            return "gemini"
        if "groq" in p:
            return "groq"
        if "openrouter" in p:
            return "openrouter"
        if "anthropic" in p or "claude" in p:
            return "anthropic"
        if "cohere" in p:
            return "cohere"
        if "ollama" in p:
            return "ollama"
        if "openai" in p:
            return "openai"
        return "openai_compatible"

    @classmethod
    def get_base_endpoint(cls, norm_provider: str, custom_endpoint: Optional[str]) -> str:
        if custom_endpoint and custom_endpoint.strip():
            return custom_endpoint.strip().rstrip("/")
        return cls.DEFAULT_ENDPOINTS.get(norm_provider, cls.DEFAULT_ENDPOINTS["openai_compatible"])

    @classmethod
    def extract_json(cls, raw_text: str) -> Dict[str, Any]:
        """
        Extrae un objeto JSON válido desde la salida de cualquier LLM,
        manejando respuestas puras, bloques Markdown con ```json o texto con JSON embebido.
        """
        if not raw_text or not raw_text.strip():
            return {}

        clean = raw_text.strip()

        # 1. Intento directo
        try:
            return json.loads(clean)
        except Exception:
            pass

        # 2. Bloque de código Markdown con ```json ... ```
        fence_match = re.search(r'```(?:json)?\s*(\{[\s\S]*?\})\s*```', clean, re.DOTALL)
        if fence_match:
            try:
                return json.loads(fence_match.group(1))
            except Exception:
                pass

        # 3. Primer objeto con llaves { ... }
        brace_match = re.search(r'(\{[\s\S]*\})', clean)
        if brace_match:
            try:
                return json.loads(brace_match.group(1))
            except Exception:
                pass

        print(f"[UniversalAIAdapter] Advertencia: No se pudo parsear JSON. Texto recibido: {clean[:200]}")
        return {}

    @classmethod
    def analyze_similarity(
        cls,
        provider: str,
        model: Optional[str],
        api_key: str,
        endpoint_url: Optional[str],
        prompt: str,
        system_instruction: str,
        timeout: int = 30
    ) -> Tuple[Dict[str, Any], int]:
        """
        Enruta y ejecuta la solicitud de análisis de integridad académica hacia el proveedor activo.
        Retorna (parsed_json_dict, tokens_consumed).
        """
        norm_p = cls.normalize_provider(provider)
        target_model = (model.strip() if model and model.strip() else cls.DEFAULT_MODELS.get(norm_p, "default"))
        base_endpoint = cls.get_base_endpoint(norm_p, endpoint_url)

        if norm_p == "gemini":
            return cls._call_gemini(target_model, api_key, prompt, system_instruction, timeout)
        elif norm_p in ("openai", "groq", "openrouter", "ollama", "openai_compatible"):
            return cls._call_openai_compatible(norm_p, base_endpoint, target_model, api_key, prompt, system_instruction, timeout)
        elif norm_p == "anthropic":
            return cls._call_anthropic(base_endpoint, target_model, api_key, prompt, system_instruction, timeout)
        elif norm_p == "cohere":
            return cls._call_cohere(base_endpoint, target_model, api_key, prompt, system_instruction, timeout)
        else:
            return cls._call_openai_compatible("openai_compatible", base_endpoint, target_model, api_key, prompt, system_instruction, timeout)

    @classmethod
    def _call_gemini(
        cls,
        model: str,
        api_key: str,
        prompt: str,
        system_instruction: str,
        timeout: int
    ) -> Tuple[Dict[str, Any], int]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key.strip()}"
        payload = {
            "system_instruction": {
                "parts": [{"text": system_instruction}]
            },
            "contents": [
                {
                    "parts": [{"text": prompt}]
                }
            ],
            "generationConfig": {
                "temperature": 0.1,
                "response_mime_type": "application/json"
            }
        }
        res = requests.post(url, json=payload, timeout=timeout)
        if res.status_code != 200:
            raise RuntimeError(f"Google Gemini API error ({res.status_code}): {res.text[:300]}")

        res_json = res.json()
        tokens = res_json.get("usageMetadata", {}).get("totalTokenCount", 0)
        candidates = res_json.get("candidates", [])
        if not candidates:
            return {}, tokens

        text_out = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
        return cls.extract_json(text_out), tokens

    @classmethod
    def _call_openai_compatible(
        cls,
        norm_p: str,
        base_endpoint: str,
        model: str,
        api_key: str,
        prompt: str,
        system_instruction: str,
        timeout: int
    ) -> Tuple[Dict[str, Any], int]:
        url = f"{base_endpoint}/chat/completions"
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key.strip()}" if api_key else ""
        }
        if norm_p == "openrouter":
            headers["HTTP-Referer"] = "https://cocid.edu.mx"
            headers["X-Title"] = "Plataforma COCID"

        # Intentar primero con modo JSON estructurado si está soportado
        payload = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.1,
            "response_format": {"type": "json_object"}
        }

        res = requests.post(url, json=payload, headers=headers, timeout=timeout)
        # Si el modelo o endpoint rechaza response_format (error 400), reintentar sin él
        if res.status_code == 400 and "response_format" in res.text:
            payload.pop("response_format", None)
            res = requests.post(url, json=payload, headers=headers, timeout=timeout)

        if res.status_code != 200:
            raise RuntimeError(f"{norm_p.upper()} API error ({res.status_code}): {res.text[:300]}")

        res_json = res.json()
        tokens = res_json.get("usage", {}).get("total_tokens", 0)
        choices = res_json.get("choices", [])
        if not choices:
            return {}, tokens

        content = choices[0].get("message", {}).get("content", "")
        return cls.extract_json(content), tokens

    @classmethod
    def _call_anthropic(
        cls,
        base_endpoint: str,
        model: str,
        api_key: str,
        prompt: str,
        system_instruction: str,
        timeout: int
    ) -> Tuple[Dict[str, Any], int]:
        url = f"{base_endpoint}/messages"
        headers = {
            "x-api-key": api_key.strip(),
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json"
        }
        payload = {
            "model": model,
            "max_tokens": 2048,
            "system": system_instruction,
            "messages": [
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.1
        }
        res = requests.post(url, json=payload, headers=headers, timeout=timeout)
        if res.status_code != 200:
            raise RuntimeError(f"Anthropic API error ({res.status_code}): {res.text[:300]}")

        res_json = res.json()
        usage = res_json.get("usage", {})
        tokens = usage.get("input_tokens", 0) + usage.get("output_tokens", 0)
        content_parts = res_json.get("content", [])
        text_out = "".join(part.get("text", "") for part in content_parts if part.get("type") == "text")
        return cls.extract_json(text_out), tokens

    @classmethod
    def _call_cohere(
        cls,
        base_endpoint: str,
        model: str,
        api_key: str,
        prompt: str,
        system_instruction: str,
        timeout: int
    ) -> Tuple[Dict[str, Any], int]:
        url = f"{base_endpoint}/chat"
        headers = {
            "Authorization": f"Bearer {api_key.strip()}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.1
        }
        res = requests.post(url, json=payload, headers=headers, timeout=timeout)
        if res.status_code != 200:
            raise RuntimeError(f"Cohere API error ({res.status_code}): {res.text[:300]}")

        res_json = res.json()
        tokens = res_json.get("usage", {}).get("tokens", {}).get("total_tokens", 0)
        content_items = res_json.get("message", {}).get("content", [])
        text_out = "".join(item.get("text", "") for item in content_items if isinstance(item, dict))
        return cls.extract_json(text_out), tokens

    @classmethod
    def test_connection(
        cls,
        provider: str,
        api_key: str,
        model: Optional[str] = None,
        endpoint_url: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Valida en tiempo real las credenciales, endpoint y disponibilidad del modelo.
        Mide la latencia en milisegundos y retorna diagnóstico detallado.
        """
        if not api_key or not api_key.strip():
            return {
                "success": False,
                "provider": provider,
                "model": model or "desconocido",
                "latency_ms": 0,
                "message": "La API Key no puede estar vacía."
            }

        norm_p = cls.normalize_provider(provider)
        target_model = (model.strip() if model and model.strip() else cls.DEFAULT_MODELS.get(norm_p, "default"))
        base_endpoint = cls.get_base_endpoint(norm_p, endpoint_url)

        start_time = time.time()
        try:
            if norm_p == "gemini":
                # Validar con llamada rápida a models
                url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key.strip()}"
                res = requests.get(url, timeout=10)
                latency = round((time.time() - start_time) * 1000, 2)
                if res.status_code == 200:
                    models_count = len(res.json().get("models", []))
                    return {
                        "success": True,
                        "provider": "Google Gemini",
                        "model": target_model,
                        "latency_ms": latency,
                        "message": f"Conexión exitosa con Google Gemini. ({models_count} modelos disponibles)",
                        "details": {"models_available": models_count}
                    }
                else:
                    err_msg = res.json().get("error", {}).get("message", res.text[:200])
                    return {
                        "success": False,
                        "provider": "Google Gemini",
                        "model": target_model,
                        "latency_ms": latency,
                        "message": f"Fallo de autenticación con Gemini ({res.status_code}): {err_msg}"
                    }

            elif norm_p in ("openai", "groq", "openrouter", "ollama", "openai_compatible"):
                url = f"{base_endpoint}/chat/completions"
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key.strip()}" if api_key else ""
                }
                if norm_p == "openrouter":
                    headers["HTTP-Referer"] = "https://cocid.edu.mx"
                    headers["X-Title"] = "Plataforma COCID"

                payload = {
                    "model": target_model,
                    "messages": [{"role": "user", "content": "ping"}],
                    "max_tokens": 5,
                    "temperature": 0.1
                }
                res = requests.post(url, json=payload, headers=headers, timeout=12)
                latency = round((time.time() - start_time) * 1000, 2)
                if res.status_code == 200:
                    return {
                        "success": True,
                        "provider": provider,
                        "model": target_model,
                        "latency_ms": latency,
                        "message": f"Conexión exitosa con {provider} (modelo: {target_model}). Latencia: {latency} ms."
                    }
                else:
                    try:
                        err_json = res.json()
                        err_msg = err_json.get("error", {}).get("message", res.text[:200])
                    except Exception:
                        err_msg = res.text[:200]
                    return {
                        "success": False,
                        "provider": provider,
                        "model": target_model,
                        "latency_ms": latency,
                        "message": f"Error de {provider} ({res.status_code}): {err_msg}"
                    }

            elif norm_p == "anthropic":
                url = f"{base_endpoint}/messages"
                headers = {
                    "x-api-key": api_key.strip(),
                    "anthropic-version": "2023-06-01",
                    "Content-Type": "application/json"
                }
                payload = {
                    "model": target_model,
                    "max_tokens": 5,
                    "messages": [{"role": "user", "content": "ping"}]
                }
                res = requests.post(url, json=payload, headers=headers, timeout=12)
                latency = round((time.time() - start_time) * 1000, 2)
                if res.status_code == 200:
                    return {
                        "success": True,
                        "provider": "Anthropic (Claude)",
                        "model": target_model,
                        "latency_ms": latency,
                        "message": f"Conexión exitosa con Anthropic (modelo: {target_model}). Latencia: {latency} ms."
                    }
                else:
                    err_msg = res.json().get("error", {}).get("message", res.text[:200])
                    return {
                        "success": False,
                        "provider": "Anthropic",
                        "model": target_model,
                        "latency_ms": latency,
                        "message": f"Error de Anthropic ({res.status_code}): {err_msg}"
                    }

            elif norm_p == "cohere":
                url = f"{base_endpoint}/chat"
                headers = {
                    "Authorization": f"Bearer {api_key.strip()}",
                    "Content-Type": "application/json"
                }
                payload = {
                    "model": target_model,
                    "messages": [{"role": "user", "content": "ping"}],
                    "temperature": 0.1
                }
                res = requests.post(url, json=payload, headers=headers, timeout=12)
                latency = round((time.time() - start_time) * 1000, 2)
                if res.status_code == 200:
                    return {
                        "success": True,
                        "provider": "Cohere",
                        "model": target_model,
                        "latency_ms": latency,
                        "message": f"Conexión exitosa con Cohere (modelo: {target_model}). Latencia: {latency} ms."
                    }
                else:
                    err_msg = res.text[:200]
                    return {
                        "success": False,
                        "provider": "Cohere",
                        "model": target_model,
                        "latency_ms": latency,
                        "message": f"Error de Cohere ({res.status_code}): {err_msg}"
                    }

        except requests.exceptions.Timeout:
            latency = round((time.time() - start_time) * 1000, 2)
            return {
                "success": False,
                "provider": provider,
                "model": target_model,
                "latency_ms": latency,
                "message": f"Tiempo de espera agotado al conectar con {provider} ({base_endpoint})."
            }
        except requests.exceptions.ConnectionError:
            latency = round((time.time() - start_time) * 1000, 2)
            return {
                "success": False,
                "provider": provider,
                "model": target_model,
                "latency_ms": latency,
                "message": f"No se pudo establecer conexión de red con el host ({base_endpoint}). Verifique la URL."
            }
        except Exception as e:
            latency = round((time.time() - start_time) * 1000, 2)
            return {
                "success": False,
                "provider": provider,
                "model": target_model,
                "latency_ms": latency,
                "message": f"Error inesperado al probar {provider}: {str(e)}"
            }

ai_adapter = UniversalAIAdapter()
