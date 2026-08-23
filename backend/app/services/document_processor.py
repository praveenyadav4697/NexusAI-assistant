"""Document parsing and chunking for RAG ingestion."""
import hashlib
import io
import re
from typing import List

import pdfplumber
import docx2txt
from pptx import Presentation
from markdown import markdown


SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".doc", ".pptx", ".txt", ".md"}


def get_file_type(filename: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    mapping = {"pdf": "pdf", "docx": "docx", "doc": "docx", "pptx": "pptx", "txt": "txt", "md": "md"}
    return mapping.get(ext, "unknown")


def is_supported(filename: str) -> bool:
    return any(filename.lower().endswith(ext) for ext in SUPPORTED_EXTENSIONS)


def parse_document(content: bytes, filename: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext == "pdf":
        return _parse_pdf(content)
    elif ext in ("docx", "doc"):
        return _parse_docx(content)
    elif ext == "pptx":
        return _parse_pptx(content)
    elif ext == "md":
        return _parse_markdown(content)
    elif ext == "txt":
        return content.decode("utf-8", errors="ignore")
    else:
        raise ValueError(f"Unsupported file type: {ext}")


def _parse_pdf(content: bytes) -> str:
    text_parts = []
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text_parts.append(page_text)
    return "\n\n".join(text_parts)


def _parse_docx(content: bytes) -> str:
    return docx2txt.process(io.BytesIO(content))


def _parse_pptx(content: bytes) -> str:
    prs = Presentation(io.BytesIO(content))
    slides_text = []
    for slide in prs.slides:
        slide_text = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    if para.text.strip():
                        slide_text.append(para.text)
        if slide_text:
            slides_text.append("\n".join(slide_text))
    return "\n\n".join(slides_text)


def _parse_markdown(content: bytes) -> str:
    md_text = content.decode("utf-8", errors="ignore")
    return re.sub(r"\s+", " ", markdown(md_text)).strip()


def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
    """Split text into overlapping chunks for RAG."""
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= chunk_size:
        return [text]

    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        start = end - overlap

    return [c for c in chunks if c.strip()]


def compute_content_hash(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()
