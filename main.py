from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, FileResponse
from pydantic import BaseModel, validator
from typing import Optional, List, Dict, Any
import os
import json
import uvicorn
from coach_agent import CoachAgent
from classifier import Classifier

app = FastAPI(title="PROYECTO IRIS", description="AI Coach for Call Centers")

# Initialize AI components
coach = CoachAgent()
classifier = Classifier()

# Moderator credentials (in production, use proper authentication)
MODERATOR_CREDENTIALS = {
    "admin": "iris2024",
    "supervisor": "coach123"
}

class CoachRequest(BaseModel):
    rol: str
    problema: str
    metricas: Optional[Dict[str, float]] = None
    contexto: Optional[str] = None
    depth: Optional[str] = "intermedio"
    
    @validator('rol')
    def validate_rol(cls, v):
        if v not in ['agente', 'moderador']:
            raise ValueError('rol must be either "agente" or "moderador"')
        return v
    
    @validator('depth')
    def validate_depth(cls, v):
        if v not in ['simple', 'intermedio', 'profundo']:
            raise ValueError('depth must be "simple", "intermedio", or "profundo"')
        return v
    
    @validator('problema')
    def validate_problema(cls, v):
        if len(v.strip()) < 10:
            raise ValueError('problema must be at least 10 characters long')
        return v

class LoginRequest(BaseModel):
    usuario: str
    contraseña: str

class ChatRequest(BaseModel):
    message: str
    session_id: str
    rol: str
    metricas: Optional[Dict[str, float]] = None
    
    @validator('message')
    def validate_message(cls, v):
        if len(v.strip()) < 3:
            raise ValueError('message must be at least 3 characters long')
        return v
        
class ExportRequest(BaseModel):
    respuesta_formateada: str
    titulo: Optional[str] = "Plan de Coaching - PROYECTO IRIS"

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "ok"}

@app.post("/login")
async def login(request: LoginRequest):
    """Login endpoint for moderators"""
    if request.usuario in MODERATOR_CREDENTIALS and MODERATOR_CREDENTIALS[request.usuario] == request.contraseña:
        return {"success": True, "message": "Login exitoso"}
    else:
        raise HTTPException(status_code=401, detail="Credenciales inválidas")

@app.post("/chat")
async def chat_with_iris(request: ChatRequest):
    """Main chat endpoint for continuous conversation"""
    try:
        response = await coach.chat_response(
            message=request.message,
            session_id=request.session_id,
            rol=request.rol,
            metricas=request.metricas
        )
        
        # Classify the current message for UI feedback
        classification = classifier.classify_problem(request.message)
        
        return {
            "response": response,
            "clasificacion": classification,
            "riesgo_alto": classification.get("riesgo_alto", False),
            "session_id": request.session_id
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error in chat: {str(e)}")

@app.post("/chat/clear")
async def clear_chat(session_id: str):
    """Clear chat history for a session"""
    try:
        coach.clear_conversation(session_id)
        return {"message": "Conversation cleared", "session_id": session_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error clearing chat: {str(e)}")

@app.post("/coach")
async def get_coaching_plan(request: CoachRequest):
    """Main coaching endpoint"""
    try:
        # Classify the problem
        classification = classifier.classify_problem(request.problema)
        
        # Check if we need more information
        if len(request.problema.strip()) < 30:
            preguntas = classifier.generate_intake_questions(request.problema, request.rol)
            return {
                "respuesta_formateada": None,
                "clasificacion": classification,
                "preguntas_clave": preguntas,
                "riesgo_alto": classification.get("riesgo_alto", False),
                "kpis_sugeridos": ["AHT", "CSAT", "FCR", "tasa_cierre", "QA"],
                "depth_efectivo": request.depth
            }
        
        # Generate coaching response
        respuesta = await coach.generate_coaching_response(
            problema=request.problema,
            rol=request.rol,
            metricas=request.metricas,
            contexto=request.contexto,
            depth=request.depth or "intermedio"
        )
        
        return {
            "respuesta_formateada": respuesta,
            "clasificacion": classification,
            "preguntas_clave": None,
            "riesgo_alto": classification.get("riesgo_alto", False),
            "kpis_sugeridos": ["AHT", "CSAT", "FCR", "tasa_cierre", "QA"],
            "depth_efectivo": request.depth
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating coaching plan: {str(e)}")

@app.post("/export-md")
async def export_markdown(request: ExportRequest):
    """Export coaching plan as markdown file"""
    try:
        # Create markdown content
        markdown_content = f"# {request.titulo}\n\n"
        markdown_content += f"Generado por PROYECTO IRIS - Coach de IA para Call Centers\n\n"
        markdown_content += "---\n\n"
        markdown_content += request.respuesta_formateada
        
        # Create a temporary file response
        filename = "plan_coaching_iris.md"
        
        response = Response(
            content=markdown_content,
            media_type="text/markdown",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
        
        return response
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error exporting markdown: {str(e)}")

@app.get("/quote")
async def get_daily_quote():
    """Get motivational quote of the day"""
    quotes = [
        {
            "text": "El éxito no es final, el fracaso no es fatal: es el coraje de continuar lo que cuenta.",
            "author": "Winston Churchill"
        },
        {
            "text": "La calidad nunca es un accidente; siempre es el resultado de un esfuerzo inteligente.",
            "author": "John Ruskin"
        },
        {
            "text": "El servicio al cliente no es un departamento, es una actitud.",
            "author": "Anónimo"
        },
        {
            "text": "Tu actitud, no tu aptitud, determinará tu altitud.",
            "author": "Zig Ziglar"
        },
        {
            "text": "La excelencia es un arte ganado por entrenamiento y habituación.",
            "author": "Aristóteles"
        }
    ]
    
    import random
    quote = random.choice(quotes)
    return quote

# Serve static files
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", response_class=HTMLResponse)
async def read_root():
    """Serve the main application"""
    try:
        with open("static/index.html", "r", encoding="utf-8") as f:
            return HTMLResponse(content=f.read(), status_code=200)
    except FileNotFoundError:
        return HTMLResponse(content="<h1>Application not found</h1>", status_code=404)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=5000)
