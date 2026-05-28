import os
import urllib.request
import zipfile

# Create database and database/sources directories
os.makedirs("database/sources", exist_ok=True)

# List of files to download
downloads = {
    "cefrj-vocab.csv": "https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/cefrj-vocabulary-profile-1.5.csv",
    "cefrj-grammar.csv": "https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/cefrj-grammar-profile-20180315.csv",
    "subtlex-us.json": "https://raw.githubusercontent.com/words/subtlex-word-frequencies/master/index.json",
    "anhviet109K.txt": "https://raw.githubusercontent.com/yenthanh132/avdict-database-sqlite-converter/master/anhviet109K.txt",
    "vie-eng.zip": "https://www.manythings.org/anki/vie-eng.zip"
}

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.3'
}

for filename, url in downloads.items():
    dest_path = os.path.join("database/sources", filename)
    print(f"Downloading {filename} from {url}...")
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req) as response:
            with open(dest_path, "wb") as f:
                f.write(response.read())
        print(f"Downloaded {filename} successfully.")
    except Exception as e:
        print(f"Error downloading {filename}: {e}")

# Extract vie-eng.zip
zip_path = "database/sources/vie-eng.zip"
if os.path.exists(zip_path):
    print("Extracting vie-eng.zip...")
    try:
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall("database/sources")
        print("Extracted successfully.")
    except Exception as e:
        print(f"Error extracting zip: {e}")
