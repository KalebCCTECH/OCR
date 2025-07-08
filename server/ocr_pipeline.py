import argparse
import os
import cv2
import numpy as np
from PIL import Image
import pytesseract
from concurrent.futures import ThreadPoolExecutor
import Levenshtein
import spacy
from typing import List, Set

# Optional: Google Cloud Vision
try:
    from google.cloud import vision
    GCV_AVAILABLE = True
except ImportError:
    GCV_AVAILABLE = False

# Load spaCy model
try:
    nlp = spacy.load("en_core_web_sm")
except Exception:
    nlp = None

def preprocess_image(image_path: str) -> np.ndarray:
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    img = cv2.medianBlur(img, 3)
    img = cv2.equalizeHist(img)
    _, img = cv2.threshold(img, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    coords = np.column_stack(np.where(img > 0))
    if coords.shape[0] > 0:
        angle = cv2.minAreaRect(coords)[-1]
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle
        (h, w) = img.shape[:2]
        M = cv2.getRotationMatrix2D((w // 2, h // 2), angle, 1.0)
        img = cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return img

def ocr_tesseract(image: np.ndarray, lang: str = 'eng') -> str:
    pil_img = Image.fromarray(image)
    return pytesseract.image_to_string(pil_img, lang=lang)

def ocr_google_cloud(image_path: str) -> str:
    if not GCV_AVAILABLE:
        raise ImportError("google-cloud-vision is not installed.")
    client = vision.ImageAnnotatorClient()
    with open(image_path, 'rb') as image_file:
        content = image_file.read()
    image = vision.Image(content=content)
    response = client.text_detection(image=image)
    return response.text_annotations[0].description if response.text_annotations else ''

def load_dictionary(dict_path: str) -> Set[str]:
    with open(dict_path, 'r', encoding='utf-8') as f:
        return set(w.strip() for w in f if w.strip())

def correct_word(word: str, dictionary: Set[str]) -> str:
    if word in dictionary:
        return word
    # Only check words of similar length for speed
    candidates = [w for w in dictionary if abs(len(w) - len(word)) <= 2]
    if not candidates:
        return word
    return min(candidates, key=lambda x: Levenshtein.distance(word, x))

def analyze_context(text: str) -> List[str]:
    if not nlp:
        return []
    doc = nlp(text)
    return [token.text for token in doc if token.pos_ == "VERB"]

def process_image(image_path: str, dictionary: Set[str], ocr_engine: str = 'tesseract', lang: str = 'eng'):
    img = preprocess_image(image_path)
    if ocr_engine == 'tesseract':
        text = ocr_tesseract(img, lang=lang)
    elif ocr_engine == 'gcv':
        text = ocr_google_cloud(image_path)
    else:
        raise ValueError('Unknown OCR engine')
    words = text.split()
    corrected = [correct_word(w, dictionary) for w in words]
    context = analyze_context(' '.join(corrected))
    return {
        'original': text,
        'corrected': ' '.join(corrected),
        'context_verbs': context
    }

def process_images(image_paths: List[str], dictionary: Set[str], ocr_engine: str = 'tesseract', lang: str = 'eng', threads: int = 4):
    with ThreadPoolExecutor(max_workers=threads) as executor:
        results = list(executor.map(lambda p: process_image(p, dictionary, ocr_engine, lang), image_paths))
    return results

def collect_user_feedback(result: dict):
    print("\n--- OCR Result ---")
    print("Original:", result['original'])
    print("Corrected:", result['corrected'])
    feedback = input("Is the corrected text accurate? (y/n): ")
    if feedback.strip().lower() == 'n':
        correction = input("Please provide the correct text: ")
        return correction
    return result['corrected']

def main():
    parser = argparse.ArgumentParser(description='Enhanced OCR Pipeline')
    parser.add_argument('--image', type=str, help='Path to image or directory of images', required=True)
    parser.add_argument('--dictionary', type=str, help='Path to wordlist/dictionary file', required=True)
    parser.add_argument('--ocr', type=str, choices=['tesseract', 'gcv'], default='tesseract', help='OCR engine to use')
    parser.add_argument('--lang', type=str, default='eng', help='Language for OCR')
    parser.add_argument('--threads', type=int, default=4, help='Number of threads for processing')
    parser.add_argument('--feedback', action='store_true', help='Enable user feedback loop')
    args = parser.parse_args()

    if os.path.isdir(args.image):
        image_paths = [os.path.join(args.image, f) for f in os.listdir(args.image) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.bmp', '.tiff'))]
    else:
        image_paths = [args.image]

    dictionary = load_dictionary(args.dictionary)
    results = process_images(image_paths, dictionary, args.ocr, args.lang, args.threads)

    for i, result in enumerate(results):
        print(f"\nResult for {image_paths[i]}:")
        print("Original OCR:", result['original'])
        print("Corrected:", result['corrected'])
        print("Contextual verbs:", result['context_verbs'])
        if args.feedback:
            correction = collect_user_feedback(result)
            print("User-corrected text:", correction)

if __name__ == '__main__':
    main() 