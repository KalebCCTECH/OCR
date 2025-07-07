import os
import requests
import zipfile
import io

# URL for the latest Poppler release (update if needed)
POPPLER_URL = "https://github.com/oschwartz10612/poppler-windows/releases/download/v24.08.0-0/Release-24.08.0-0.zip"
POPPLER_DIR = "poppler"

def download_and_extract_poppler(url=POPPLER_URL, extract_to=POPPLER_DIR):
    print("Downloading Poppler...")
    response = requests.get(url)
    response.raise_for_status()
    print("Extracting Poppler...")
    with zipfile.ZipFile(io.BytesIO(response.content)) as z:
        z.extractall(extract_to)
    print(f"Poppler extracted to: {os.path.abspath(extract_to)}")
    # Find the bin directory
    for root, dirs, files in os.walk(extract_to):
        if "pdftotext.exe" in files:
            print(f"Poppler bin directory: {root}")
            return root
    print("Poppler bin directory not found.")
    return None

if __name__ == "__main__":
    bin_path = download_and_extract_poppler()
    print(f"Use this path as poppler_path in your code: {bin_path}") 