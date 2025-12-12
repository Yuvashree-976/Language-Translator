from flask import Flask, render_template, request, jsonify
from deep_translator import GoogleTranslator
from gtts import gTTS
import os
import uuid
from datetime import datetime
import json

app = Flask(__name__)

# Expanded language support
LANGUAGES = {
    'auto': 'Auto Detect',
    'en': 'English',
    'hi': 'Hindi',
    'ta': 'Tamil',
    'te': 'Telugu',
    'ml': 'Malayalam',
    'kn': 'Kannada',
    'bn': 'Bengali',
    'mr': 'Marathi',
    'gu': 'Gujarati',
    'pa': 'Punjabi',
    'ur': 'Urdu',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'it': 'Italian',
    'pt': 'Portuguese',
    'ru': 'Russian',
    'ja': 'Japanese',
    'ko': 'Korean',
    'zh-CN': 'Chinese (Simplified)',
    'ar': 'Arabic',
    'tr': 'Turkish',
    'nl': 'Dutch',
    'pl': 'Polish',
    'vi': 'Vietnamese',
    'th': 'Thai',
    'id': 'Indonesian'
}


@app.route('/')
def index():
    return render_template('index.html', languages=LANGUAGES)


@app.route('/translate', methods=['POST'])
def translate_text():
    data = request.json
    text = data.get('text', '').strip()
    src_lang = data.get('src', 'auto')
    dest_lang = data.get('dest', 'en')

    if not text:
        return jsonify({"error": "No text provided"}), 400

    if len(text) > 5000:
        return jsonify({"error": "Text exceeds 5000 character limit"}), 400

    try:
        # Detect language if auto is selected
        detected_lang = src_lang
        if src_lang == 'auto':
            detected_lang = 'auto'

        translated_text = GoogleTranslator(source=src_lang, target=dest_lang).translate(text)

        # Character count
        char_count = len(text)
        translated_count = len(translated_text)

        return jsonify({
            "translated_text": translated_text,
            "detected_language": detected_lang,
            "source_char_count": char_count,
            "translated_char_count": translated_count,
            "timestamp": datetime.now().strftime("%H:%M:%S")
        })
    except Exception as e:
        return jsonify({"error": f"Translation error: {str(e)}"}), 500


@app.route('/speak', methods=['POST'])
def speak_text():
    data = request.json
    text = data.get('text', '').strip()
    lang = data.get('lang', 'en')

    if not text:
        return jsonify({"error": "No text provided"}), 400

    try:
        # Map language codes for gTTS compatibility
        tts_lang = lang.replace('zh-CN', 'zh-cn')

        # Generate unique filename
        filename = f"speech_{uuid.uuid4().hex}.mp3"
        filepath = os.path.join("static", "audio", filename)

        # Ensure folder exists
        os.makedirs(os.path.dirname(filepath), exist_ok=True)

        # Generate MP3 with gTTS
        tts = gTTS(text=text, lang=tts_lang, slow=False)
        tts.save(filepath)

        return jsonify({
            "status": "success",
            "file": f"/static/audio/{filename}",
            "filename": filename
        })
    except Exception as e:
        return jsonify({"error": f"Text-to-speech error: {str(e)}"}), 500


@app.route('/history', methods=['GET'])
def get_history():
    # Simple history retrieval (in production, use a database)
    history_file = 'translation_history.json'
    if os.path.exists(history_file):
        with open(history_file, 'r', encoding='utf-8') as f:
            return jsonify(json.load(f))
    return jsonify([])


@app.route('/history', methods=['POST'])
def save_history():
    data = request.json
    history_file = 'translation_history.json'

    history = []
    if os.path.exists(history_file):
        with open(history_file, 'r', encoding='utf-8') as f:
            history = json.load(f)

    # Keep only last 50 entries
    history.insert(0, data)
    history = history[:50]

    with open(history_file, 'w', encoding='utf-8') as f:
        json.dump(history, f, ensure_ascii=False, indent=2)

    return jsonify({"status": "success"})


@app.route('/cleanup', methods=['POST'])
def cleanup_audio():
    try:
        audio_dir = os.path.join("static", "audio")
        if os.path.exists(audio_dir):
            for file in os.listdir(audio_dir):
                file_path = os.path.join(audio_dir, file)
                # Delete files older than 1 hour
                if os.path.isfile(file_path):
                    file_age = datetime.now().timestamp() - os.path.getmtime(file_path)
                    if file_age > 3600:  # 1 hour
                        os.remove(file_path)
        return jsonify({"status": "success"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True)
