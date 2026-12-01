import json
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Header
from typing import List, Optional
from .models import (
    LsmPredictRequest, 
    LsmPredictionResponse, 
    LsmGlossaryItem,
    LsmCollectSampleRequest,
    LsmRetrainRequest,
    LsmRetrainResponse,
    LsmManualPostureConfig,
    LsmManualPostureResponse,
    LsmRefinementStatusResponse
)
from .service import lsm_service

router = APIRouter(prefix="/lsm", tags=["Lengua de Señas Mexicana"])

@router.post("/predict", response_model=LsmPredictionResponse)
async def predict_sign(request: LsmPredictRequest):
    """
    Inferencia de seña LSM para un fotograma individual enviado vía HTTP REST.
    """
    try:
        return await lsm_service.predict_frame(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en el motor de visión LSM: {str(e)}")

@router.post("/collect-sample")
async def collect_sample(request: LsmCollectSampleRequest):
    """
    Recopila fotogramas o vectores de características de la mano del usuario para una letra.
    """
    try:
        return lsm_service.collect_samples(
            letter=request.letter,
            samples=request.samples,
            images=request.images
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/retrain", response_model=LsmRetrainResponse)
async def retrain_model(request: LsmRetrainRequest):
    """
    Reentrena incrementalmente la Red Neuronal (MLP) con las muestras del usuario en <1 segundo.
    """
    try:
        letter = request.letter or "A"
        samples = request.samples or []
        res = lsm_service.retrain_model(
            letter=letter,
            samples=samples,
            num_epochs=request.num_epochs or 15
        )
        return LsmRetrainResponse(**res)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/posture-config/{letter}", response_model=LsmManualPostureResponse)
async def get_posture_config(letter: str, x_user_role: Optional[str] = Header(None)):
    """
    Obtiene la configuración manual de postura de una letra (Exclusivo Administrador).
    """
    if x_user_role != "ADMIN":
        raise HTTPException(status_code=403, detail="Acceso denegado: Se requiere rol de Administrador")
    try:
        data = lsm_service.get_posture_config(letter)
        return LsmManualPostureResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/posture-config", response_model=LsmManualPostureResponse)
async def save_posture_config(
    request: LsmManualPostureConfig, 
    x_user_role: Optional[str] = Header(None),
    x_user_email: Optional[str] = Header(None)
):
    """
    Guarda la configuración manual de postura y adapta el modelo neuronal (Exclusivo Administrador).
    """
    if x_user_role != "ADMIN":
        raise HTTPException(status_code=403, detail="Acceso denegado: Se requiere rol de Administrador")
    try:
        data = lsm_service.save_posture_config(request.model_dump(), admin_user=x_user_email)
        return LsmManualPostureResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/refinement-status", response_model=LsmRefinementStatusResponse)
async def get_refinement_status():
    """
    Retorna el estado de persistencia de letras con calibración refinada por cámara o manual.
    """
    try:
        data = lsm_service.get_refinement_status()
        return LsmRefinementStatusResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/glossary", response_model=List[LsmGlossaryItem])
async def get_glossary():
    """
    Retorna el diccionario académico y dactilología oficial de Lengua de Señas Mexicana (LSM).
    """
    try:
        return lsm_service.get_glossary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.websocket("/ws")
async def websocket_lsm_stream(websocket: WebSocket, mode: Optional[str] = "calibration"):
    """
    Canal dúplex de streaming por WebSockets para procesamiento continuo de fotogramas
    de video con latencia ultra-baja (>60 FPS).
    """
    await websocket.accept()
    session_id = f"ws_{id(websocket)}"
    current_mode = mode or "calibration"
    print(f"[LSM WebSocket] Cliente conectado: {session_id} (modo inicial: {current_mode})")

    try:
        while True:
            # Soporta tanto mensajes binarios (JPEG en bytes puros) como texto JSON con base64
            message = await websocket.receive()
            
            if "bytes" in message and message["bytes"]:
                raw_bytes = message["bytes"]
                prediction = lsm_service.process_stream_frame(
                    image_bytes_or_b64=raw_bytes,
                    session_id=session_id,
                    mode=current_mode
                )
                await websocket.send_text(prediction.model_dump_json())

            elif "text" in message and message["text"]:
                payload = json.loads(message["text"])
                img_data = payload.get("image") or payload.get("image_base64")
                ts_ms = payload.get("timestamp_ms")
                req_session = payload.get("session_id") or session_id
                if "mode" in payload and payload["mode"]:
                    current_mode = payload["mode"]
                reset_calib = payload.get("reset_calibration", False)
                target_sign = payload.get("target_sign") or payload.get("target_letter")

                if img_data:
                    prediction = lsm_service.process_stream_frame(
                        image_bytes_or_b64=img_data,
                        session_id=req_session,
                        timestamp_ms=ts_ms,
                        mode=current_mode,
                        reset_calibration=reset_calib,
                        target_sign=target_sign
                    )
                    await websocket.send_text(prediction.model_dump_json())
                else:
                    await websocket.send_text(json.dumps({"error": "No image payload provided"}))

    except WebSocketDisconnect:
        print(f"[LSM WebSocket] Cliente desconectado normalmente: {session_id}")
    except Exception as e:
        print(f"[LSM WebSocket] Excepción en canal de streaming: {e}")
        try:
            await websocket.close()
        except Exception:
            pass
