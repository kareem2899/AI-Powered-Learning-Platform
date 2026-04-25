"""
RAG Pipeline: PDF -> Text -> Chunks -> Embeddings -> FAISS -> LLaMA 3.2
"""
import os
import json
import requests

VECTOR_DB_PATH = os.path.join(
    os.path.dirname(__file__), '..', '..', 'vector_db')
OLLAMA_URL = os.environ.get('OLLAMA_URL',   'http://localhost:11434')
OLLAMA_MODEL = os.environ.get('OLLAMA_MODEL', 'llama3.2')

try:
    from sentence_transformers import SentenceTransformer
    import faiss
    _model = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
    HAS_AI = True
    print("[RAG] sentence-transformers + faiss loaded")
except Exception as e:
    HAS_AI = False
    _model = None
    print(f"[RAG] Running without embeddings: {e}")

try:
    import fitz
    HAS_PYMUPDF = True
except ImportError:
    HAS_PYMUPDF = False


def _index_path(project_id):
    p = os.path.join(VECTOR_DB_PATH, str(project_id))
    os.makedirs(p, exist_ok=True)
    return p


def _load_chunks(chunks_file):
    """Safely load chunks.json — returns [] if missing or corrupted."""
    if not os.path.exists(chunks_file):
        return []
    try:
        with open(chunks_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        if isinstance(data, list):
            return data
        return []
    except Exception as e:
        print(f"[RAG] chunks.json corrupted ({e}) — resetting it")
        os.remove(chunks_file)
        return []


def _save_chunks(chunks_file, chunks):
    """Atomically write chunks.json using a temp file."""
    tmp = chunks_file + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(chunks, f, ensure_ascii=False)
    os.replace(tmp, chunks_file)  # atomic on all platforms


def extract_text(filepath):
    if HAS_PYMUPDF:
        doc = fitz.open(filepath)
        text = "\n".join(page.get_text() for page in doc)
        doc.close()
        return text
    return f"[Content of {os.path.basename(filepath)}]"


def chunk_text(text, size=800, overlap=100):
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunks.append(' '.join(words[i:i + size]))
        i += size - overlap
    return [c for c in chunks if c.strip()]


def process_pdf(filepath, project_id):
    text = extract_text(filepath)
    chunks = chunk_text(text)
    if not chunks:
        return

    idx_path = _index_path(project_id)
    chunks_file = os.path.join(idx_path, 'chunks.json')

    existing = _load_chunks(chunks_file)
    all_chunks = existing + chunks
    _save_chunks(chunks_file, all_chunks)

    if HAS_AI and _model is not None:
        embeddings = _model.encode(
            all_chunks, show_progress_bar=False).astype('float32')
        index = faiss.IndexFlatL2(embeddings.shape[1])
        index.add(embeddings)
        faiss.write_index(index, os.path.join(idx_path, 'index.faiss'))

    print(
        f"[RAG] Indexed {len(chunks)} new chunks (total {len(all_chunks)}) for project {project_id}")


def retrieve_chunks(question, project_id, top_k=5):
    idx_path = _index_path(project_id)
    chunks_file = os.path.join(idx_path, 'chunks.json')
    chunks = _load_chunks(chunks_file)

    if not chunks:
        return []

    if HAS_AI and _model is not None:
        faiss_file = os.path.join(idx_path, 'index.faiss')
        if os.path.exists(faiss_file):
            index = faiss.read_index(faiss_file)
            q_emb = _model.encode(
                [question], show_progress_bar=False).astype('float32')
            _, ids = index.search(q_emb, min(top_k, len(chunks)))
            return [chunks[i] for i in ids[0] if 0 <= i < len(chunks)]

    return chunks[:top_k]


def query_rag(question, project_id, history=None):
    context_chunks = retrieve_chunks(question, project_id)
    context = "\n\n---\n\n".join(
        context_chunks) if context_chunks else "No documents uploaded yet."

    system = """You are StudyAI, a warm and expert AI tutor created by Karim Hasabelnaby.
Answer clearly using the document context. Use markdown formatting when helpful.
If the context does not contain the answer, say so and use your general knowledge."""

    messages = []
    if history:
        for h in history[-6:]:
            messages.append({'role': h['role'], 'content': h['content']})
    messages.append({
        'role': 'user',
        'content': f"Document context:\n{context}\n\nQuestion: {question}"
    })

    payload = {
        'model':    OLLAMA_MODEL,
        'messages': [{'role': 'system', 'content': system}] + messages,
        'stream':   False
    }

    print(f"[RAG] Calling Ollama model={OLLAMA_MODEL}")
    resp = requests.post(f"{OLLAMA_URL}/api/chat", json=payload, timeout=180)
    resp.raise_for_status()

    data = resp.json()
    content = data['message']['content']
    print(f"[RAG] Answer received ({len(content)} chars)")
    return content


def delete_project_index(project_id):
    import shutil
    p = _index_path(project_id)
    if os.path.exists(p):
        shutil.rmtree(p)
