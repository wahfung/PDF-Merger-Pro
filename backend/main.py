"""
PDF Merger Backend - FastAPI Application
"""
import os
import io
import uuid
import logging
from datetime import datetime
from typing import List, Optional
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
from PyPDF2 import PdfMerger, PdfReader
from PIL import Image
import fitz  # PyMuPDF for better PDF rendering

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="PDF Merger API",
    description="API for merging PDF files with preview functionality",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Storage paths
UPLOAD_DIR = Path("/app/uploads")
MERGED_DIR = Path("/app/merged")
PREVIEW_DIR = Path("/app/previews")

# Create directories
for dir_path in [UPLOAD_DIR, MERGED_DIR, PREVIEW_DIR]:
    dir_path.mkdir(parents=True, exist_ok=True)

# Models
class PDFInfo(BaseModel):
    id: str
    filename: str
    pages: int
    size: int
    upload_time: str

class MergeResult(BaseModel):
    id: str
    filename: str
    total_pages: int
    size: int
    source_files: List[str]
    created_at: str

class PreviewPage(BaseModel):
    page_number: int
    image_url: str
    width: int
    height: int

class MergeRequest(BaseModel):
    file_ids: List[str]
    output_filename: Optional[str] = "merged.pdf"

# In-memory storage for demo
uploaded_files: dict = {}
merged_files: dict = {}

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.post("/api/upload", response_model=PDFInfo)
async def upload_pdf(file: UploadFile = File(...)):
    """Upload a PDF file"""
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    try:
        file_id = str(uuid.uuid4())
        content = await file.read()
        file_size = len(content)
        
        # Save file
        file_path = UPLOAD_DIR / f"{file_id}.pdf"
        with open(file_path, 'wb') as f:
            f.write(content)
        
        # Get page count
        pdf_reader = PdfReader(io.BytesIO(content))
        page_count = len(pdf_reader.pages)
        
        # Store metadata
        pdf_info = PDFInfo(
            id=file_id,
            filename=file.filename,
            pages=page_count,
            size=file_size,
            upload_time=datetime.now().isoformat()
        )
        uploaded_files[file_id] = pdf_info
        
        logger.info(f"Uploaded PDF: {file.filename}, ID: {file_id}, Pages: {page_count}")
        return pdf_info
        
    except Exception as e:
        logger.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@app.get("/api/files", response_model=List[PDFInfo])
async def list_files():
    """List all uploaded PDF files"""
    return list(uploaded_files.values())

@app.delete("/api/files/{file_id}")
async def delete_file(file_id: str):
    """Delete an uploaded PDF file"""
    if file_id not in uploaded_files:
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        file_path = UPLOAD_DIR / f"{file_id}.pdf"
        if file_path.exists():
            file_path.unlink()
        
        del uploaded_files[file_id]
        logger.info(f"Deleted file: {file_id}")
        return {"message": "File deleted successfully"}
        
    except Exception as e:
        logger.error(f"Delete error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")

@app.post("/api/merge", response_model=MergeResult)
async def merge_pdfs(request: MergeRequest):
    """Merge multiple PDF files"""
    if len(request.file_ids) < 2:
        raise HTTPException(status_code=400, detail="At least 2 files are required for merging")
    
    # Validate all files exist
    for file_id in request.file_ids:
        if file_id not in uploaded_files:
            raise HTTPException(status_code=404, detail=f"File not found: {file_id}")
    
    try:
        merger = PdfMerger()
        source_files = []
        total_pages = 0
        
        for file_id in request.file_ids:
            file_path = UPLOAD_DIR / f"{file_id}.pdf"
            merger.append(str(file_path))
            source_files.append(uploaded_files[file_id].filename)
            total_pages += uploaded_files[file_id].pages
        
        # Generate merged file
        merged_id = str(uuid.uuid4())
        output_filename = request.output_filename or "merged.pdf"
        if not output_filename.endswith('.pdf'):
            output_filename += '.pdf'
        
        merged_path = MERGED_DIR / f"{merged_id}.pdf"
        merger.write(str(merged_path))
        merger.close()
        
        file_size = merged_path.stat().st_size
        
        # Store result
        result = MergeResult(
            id=merged_id,
            filename=output_filename,
            total_pages=total_pages,
            size=file_size,
            source_files=source_files,
            created_at=datetime.now().isoformat()
        )
        merged_files[merged_id] = result
        
        # Generate previews
        await generate_previews(merged_id, str(merged_path))
        
        logger.info(f"Merged {len(source_files)} files into {merged_id}, Total pages: {total_pages}")
        return result
        
    except Exception as e:
        logger.error(f"Merge error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Merge failed: {str(e)}")

async def generate_previews(merged_id: str, pdf_path: str):
    """Generate preview images for merged PDF"""
    try:
        preview_dir = PREVIEW_DIR / merged_id
        preview_dir.mkdir(parents=True, exist_ok=True)
        
        doc = fitz.open(pdf_path)
        for page_num in range(len(doc)):
            page = doc.load_page(page_num)
            # Render at 300 DPI for high quality previews
            mat = fitz.Matrix(300/72, 300/72)
            pix = page.get_pixmap(matrix=mat)
            
            img_path = preview_dir / f"page_{page_num + 1}.png"
            pix.save(str(img_path))
        
        doc.close()
        logger.info(f"Generated {len(doc)} preview images for {merged_id}")
        
    except Exception as e:
        logger.error(f"Preview generation error: {str(e)}")

@app.get("/api/preview/{merged_id}")
async def get_preview_info(merged_id: str):
    """Get preview information for a merged PDF"""
    if merged_id not in merged_files:
        raise HTTPException(status_code=404, detail="Merged file not found")
    
    preview_dir = PREVIEW_DIR / merged_id
    if not preview_dir.exists():
        raise HTTPException(status_code=404, detail="Preview not available")
    
    pages = []
    for img_file in sorted(preview_dir.glob("page_*.png")):
        page_num = int(img_file.stem.split('_')[1])
        img = Image.open(img_file)
        pages.append({
            "page_number": page_num,
            "image_url": f"/api/preview/{merged_id}/page/{page_num}",
            "width": img.width,
            "height": img.height
        })
        img.close()
    
    return {
        "merged_id": merged_id,
        "total_pages": len(pages),
        "pages": sorted(pages, key=lambda x: x["page_number"])
    }

@app.get("/api/preview/{merged_id}/page/{page_num}")
async def get_preview_page(merged_id: str, page_num: int):
    """Get a specific preview page image"""
    if merged_id not in merged_files:
        raise HTTPException(status_code=404, detail="Merged file not found")
    
    img_path = PREVIEW_DIR / merged_id / f"page_{page_num}.png"
    if not img_path.exists():
        raise HTTPException(status_code=404, detail="Page not found")
    
    return FileResponse(str(img_path), media_type="image/png")

@app.get("/api/download/{merged_id}")
async def download_merged(merged_id: str):
    """Download merged PDF file"""
    if merged_id not in merged_files:
        raise HTTPException(status_code=404, detail="Merged file not found")
    
    file_path = MERGED_DIR / f"{merged_id}.pdf"
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    result = merged_files[merged_id]
    return FileResponse(
        str(file_path),
        media_type="application/pdf",
        filename=result.filename
    )

@app.get("/api/merged", response_model=List[MergeResult])
async def list_merged():
    """List all merged PDF files"""
    return list(merged_files.values())

@app.delete("/api/merged/{merged_id}")
async def delete_merged(merged_id: str):
    """Delete a merged PDF file"""
    if merged_id not in merged_files:
        raise HTTPException(status_code=404, detail="Merged file not found")
    
    try:
        # Delete merged file
        file_path = MERGED_DIR / f"{merged_id}.pdf"
        if file_path.exists():
            file_path.unlink()
        
        # Delete preview directory
        preview_dir = PREVIEW_DIR / merged_id
        if preview_dir.exists():
            import shutil
            shutil.rmtree(preview_dir)
        
        del merged_files[merged_id]
        logger.info(f"Deleted merged file: {merged_id}")
        return {"message": "Merged file deleted successfully"}
        
    except Exception as e:
        logger.error(f"Delete merged error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
