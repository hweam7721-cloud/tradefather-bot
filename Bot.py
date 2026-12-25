import os
import time
import base64
import threading
from flask import Flask
import telebot
from groq import Groq

# سحب المفاتيح بأمان من إعدادات السحابة
TELEGRAM_TOKEN = os.environ.get("TELEGRAM_TOKEN", "").strip()
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "").strip()

bot = telebot.TeleBot(TELEGRAM_TOKEN)
client = Groq(api_key=GROQ_API_KEY)

app = Flask(__name__)

@app.route('/')
def home():
    return "🤖 Smart Trading AI Bot (Qwen 3.8 Vision) is Active 24/7!"

def run_web():
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port)

PROMPT = """
أنت محلل فني صارم جداً متخصص في صفقات الخيارات الثنائية السريعة (Scalping). مهمتك الأولى هي حماية رأس المال ورفض الصفقات العشوائية أو الضعيفة.

افحص صورة الشارت المرفقة بدقة واستخرج قراءات المؤشرات الظاهرة (الشموع اليابانية، مستويات الدعم والمقاومة، البولينجر باند، ومؤشر RSI 14).

قواعد الدخول الصارمة:
1. إشارة (شراء BUY 🟢): تُعطى فقط إذا اجتمعت شروط مؤكدة: اتجاه صاعد أو ارتداد واضح من دعم أو الحد السفلي للبولينجر، ومؤشر RSI بين 45 و 68.
2. إشارة (بيع SELL 🔴): تُعطى فقط إذا اجتمعت شروط مؤكدة: اتجاه هابط أو ارتداد واضح من مقاومة أو الحد العلوي للبولينجر، ومؤشر RSI بين 32 و 55.
3. إشارة (انتظار WAIT 🟡): تُعطى فوراً إذا كانت المؤشرات متضاربة، أو السوق في حركة عرضية ضيقة، أو السعر في منطقة تشبع (RSI فوق 70 أو تحت 30).

اكتب الرد باللغة العربية بهذا التنسيق الاحترافي المختصر:
📊 الاتجاه العام: (صاعد / هابط / عرضي)
🎯 القرار النهائي: (شراء BUY 🟢 / بيع SELL 🔴 / انتظار WAIT 🟡)
⏳ مدة الصفقة المقترحة: (بناءً على فريم الشموع في الصورة)
📈 تقرير المؤشرات:
• الشموع والبولينجر: (ملخص دقيق)
• مؤشر RSI: (القراءة التقريبية وحالتها)
⚠️ نسبة الثقة الفنية: (ضعيفة / متوسطة / عالية)
"""

@bot.message_handler(commands=['start', 'help'])
def send_welcome(message):
    bot.reply_to(message, "🚀 البوت السحابي يعمل بأحدث نموذج رؤية (Qwen 3.8 Vision) 24/7! أرسل صورة الشارت الآن.")

@bot.message_handler(commands=['status'])
def check_status(message):
    bot.reply_to(message, "✅ النظام السحابي متصل ويعمل بكامل طاقته على مدار الساعة.")

@bot.message_handler(content_types=['photo'])
def handle_photo(message):
    try:
        wait_msg = bot.reply_to(message, "⏳ جاري فحص المؤشرات بدقة...")
        file_info = bot.get_file(message.photo[-1].file_id)
        downloaded_file = bot.download_file(file_info.file_path)
        base64_image = base64.b64encode(downloaded_file).decode('utf-8')
        
        response = client.chat.completions.create(
            model="qwen/qwen3.8-27b",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": PROMPT},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"}
                        }
                    ]
                }
            ]
        )
        bot.edit_message_text(
            chat_id=message.chat.id,
            message_id=wait_msg.message_id,
            text=response.text
        )
    except Exception as e:
        bot.send_message(chat_id=message.chat.id, text=f"⚠️ حدث خطأ: {str(e)}")

if __name__ == "__main__":
    threading.Thread(target=run_web, daemon=True).start()
    print("✅ البوت السحابي يعمل الآن 24/7...")
    while True:
        try:
            bot.infinity_polling(timeout=60, long_polling_timeout=60)
        except Exception as e:
            print(f"إعادة الاتصال: {e}")
            time.sleep(5)
