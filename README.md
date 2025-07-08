# OCR/MRZ Microservice API

A universal OCR API for images, PDFs, forms, passports, IDs, and more. Ready for integration with mobile/web/IoT apps.

# Enhanced OCR Pipeline (Python)

This project now includes an advanced OCR pipeline in Python, featuring:
- Image preprocessing (denoising, contrast, binarization, deskewing)
- Local and cloud-based OCR (Tesseract, Google Cloud Vision)
- Post-processing (Levenshtein correction, spaCy context analysis)
- Real-time cross-referencing with dictionaries
- Multithreading for speed
- User feedback loop for iterative improvement

## Dependencies
- Python 3.8+
- opencv-python
- pillow
- numpy
- pytesseract
- python-Levenshtein
- spacy
- google-cloud-vision

Install with:
```bash
pip install opencv-python pillow numpy pytesseract python-Levenshtein spacy google-cloud-vision
python -m spacy download en_core_web_sm
```

## Usage
Place images to be processed in the `uploads/` directory. Run the pipeline with:
```bash
python server/ocr_pipeline.py --image uploads/your_image.png --dictionary server/wordlist.txt
```

See `server/ocr_pipeline.py` for more options and details.

---

## **Endpoints**

### **Health & Status**
- `GET /api/health` — Service health check
- `GET /api/status` — Job queue and running jobs

### **Single File OCR**
- `POST /api/ocr-mrz` — Image OCR (passport, ID, form, etc.)
  - **Body:** `multipart/form-data` with `image` field
  - **Params (optional):** `language`, `psm`, `oem`, `whitelist`, `threshold`, `blur`, `sharpen`
  - **Response:**
    ```json
    {
      "ocr_full": "...",
      "mrz_full": { ... },
      "confidence": 92.1,
      "detectedLang": "eng",
      "logs": [ ... ],
      "emails": [ ... ],
      "dates": [ ... ],
      "phones": [ ... ]
    }
    ```

- `POST /api/pdf-auto-text` — PDF OCR (auto-detects text/image-based)
  - **Body:** `multipart/form-data` with `pdf` field
  - **Params (optional):** as above
  - **Response:**
    ```json
    {
      "text": "...",
      "method": "pdftotext" | "pdfimages+ocr",
      "detectedLang": "eng",
      "logs": [ ... ],
      "emails": [ ... ],
      "dates": [ ... ],
      "phones": [ ... ]
    }
    ```

### **Batch/Async OCR**
- `POST /api/batch-ocr` — Batch OCR for multiple files
  - **Body:** `multipart/form-data` with `files[]` (up to 20)
  - **Params (optional):** as above
  - **Response:** `{ "jobId": "..." }`
- `GET /api/batch-status/:jobId` — Poll for batch job results
- **Response:**
    ```json
    {
      "status": "processing" | "done",
      "results": [ { ... }, ... ]
    }
    ```

---

## **Parameters**
- `language`: Tesseract language code (e.g., `eng`, `fra`, `spa`)
- `psm`: Page Segmentation Mode (Tesseract)
- `oem`: OCR Engine Mode (Tesseract)
- `whitelist`: Restrict recognized characters
- `threshold`, `blur`, `sharpen`: Preprocessing controls

---

## **Example: Mobile/Web Client (JavaScript/React Native)**
```js
const formData = new FormData();
formData.append('image', {
  uri: imageUri,
  type: 'image/jpeg',
  name: 'photo.jpg'
});
formData.append('language', 'eng');
const response = await fetch('http://your-server:3001/api/ocr-mrz', {
  method: 'POST',
  body: formData
});
const result = await response.json();
// Use result.ocr_full, result.mrz_full, etc.
```

---

## **OpenAPI/Swagger Spec (Excerpt)**
```yaml
openapi: 3.0.0
info:
  title: OCR/MRZ Microservice API
  version: 1.0.0
paths:
  /api/ocr-mrz:
    post:
      summary: Image OCR (passport, ID, form, etc.)
      requestBody:
        content:
          multipart/form-data:
            schema:
              type: object
              properties:
                image:
                  type: string
                  format: binary
                language:
                  type: string
                psm:
                  type: integer
                oem:
                  type: integer
                whitelist:
                  type: string
      responses:
        '200':
          description: OCR result
  /api/pdf-auto-text:
    post:
      summary: PDF OCR (auto-detects text/image-based)
      requestBody:
        content:
          multipart/form-data:
            schema:
              type: object
              properties:
                pdf:
                  type: string
                  format: binary
      responses:
        '200':
          description: OCR result
```

---

## **Production Deployment & Security**
- **CORS:** Enabled by default for cross-origin requests.
- **HTTPS:** Use a reverse proxy (e.g., Nginx) with SSL/TLS in production.
- **Authentication:** For public APIs, add API keys or OAuth (middleware can be added to Express).
- **Scaling:**
  - Use Docker/Kubernetes for containerized deployment.
  - Use a persistent store (Redis, DB) for job/results in production.
  - Run behind a load balancer for high availability.

---

## **Contact & Support**
- For integration help, open an issue or contact the maintainer.

# Gemini AI Post-Processing

- To use Gemini for OCR post-processing, add `ai=gemini` to your request (for `/api/image-ocr` and `/api/batch-ocr`).
- The response will include a `processed` field with Gemini-corrected text, and an `aiModel` field set to `gemini`.
- Requires `GEMINI_API_KEY` in your `.env` file.

### Example (cURL)
```sh
curl.exe -F "file=@yourimage.png" -F "ai=gemini" http://localhost:3001/api/image-ocr
``` 