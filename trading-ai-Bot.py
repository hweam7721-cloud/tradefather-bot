import os
import io
import time
import threading
from flask import Flask
import telebot
from google import genai
from PIL import Image

# سحب المفاتيح بأمان من إعدادات السحابة (Environment Variables)
TELEGRAM_TOKEN = os.environ.get("TELEGRAM_TOKEN", "").strip()
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()

bot = telebot.TeleBot(TELEGRAM_TOKEN)
client = genai.Client(api_key=GEMINI_API_KEY)

# خادم مصغر لإبقاء البوت مستيقظاً على السحابة
app = Flask(__name__)

@app.route('/')
def home():
    return "🤖 Trading AI Bot is Running 24/7!"

def run_web():
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port)

PROMPT = """
أنت محلل فني مؤسسي صارم جداً متخصص في صفقات الخيارات الثنائية السريعة (Scalping). مهمتك الأولى هي حماية رأس المال ورفض الصفقات العشوائية أو الضعيفة.

افحص صورة الشارت المرفقة بدقة واستخرج قراءات المؤشرات الظاهرة (الشموع اليابانية، مستويات الدعم والمقاومة، مؤشر Fractals، مؤشر MACD، ومؤشر RSI 14).

قواعد الدخول الصارمة:
1. إشارة (شراء BUY 🟢): تُعطى فقط إذا اجتمعت 3 شروط مؤكدة: اتجاه صاعد أو ارتداد واضح من دعم، زخم صاعد أو تقاطع إيجابي في MACD، ومؤشر RSI بين 50 و 68.
2. إشارة (بيع SELL 🔴): تُعطى فقط إذا اجتمعت 3 شروط مؤكدة: اتجاه هابط أو ارتداد واضح من مقاومة، زخم هابط أو تقاطع سلبي في MACD، ومؤشر RSI بين 32 و 50.
3. إشارة (انتظار WAIT 🟡): تُعطى فوراً إذا كانت المؤشرات متضاربة، أو السوق في حركة عرضية ضيقة، أو السعر في منطقة تشبع (RSI فوق 70 أو تحت 30).

اكتب الرد باللغة العربية بهذا التنسيق الاحترافي المختصر:
📊 **الاتجاه العام:** (صاعد / هابط / عرضي)
🎯 **القرار النهائي:** (شراء BUY 🟢 / بيع SELL 🔴 / انتظار WAIT 🟡)
⏳ **مدة الصفقة المقترحة:** (بناءً على فريم الشموع في الصورة)
📈 **تقرير المؤشرات:**
• **الشموع والدعوم:** (ملخص دقيق)
• **مؤشر MACD:** (إيجابي / سلبي / متذبذب)
• **مؤشر RSI:** (القراءة التقريبية وحالتها)
⚠️ **نسبة الثقة الفنية:** (ضعيفة / متوسطة / عالية)
"""

@bot.message_handler(commands=['start', 'help'])
def send_welcome(message):
    welcome_text = (
        "🚀 **أهلاً بك في نظام التداول الذكي السحابي!**\n\n"
        "• أرسل **لقطة شاشة للشارت** وسأقوم بفلترة المؤشرات فوراً.\n"
        "• أرسل `/status` للتأكد من أن البوت يعمل بكامل طاقته."
    )
    bot.reply_to(message, welcome_text, parse_mode="Markdown")

@bot.message_handler(commands=['status'])
def check_status(message):
    bot.reply_to(message, "✅ النظام السحابي متصل ويعمل بنجاح على مدار الساعة.")

@bot.message_handler(content_types=['photo'])
def handle_photo(message):
    try:
        wait_msg = bot.reply_to(message, "⏳ جاري فحص تطابق المؤشرات والدعوم...")
        file_info = bot.get_file(message.photo[-1].file_id)
        downloaded_file = bot.download_file(file_info.file_path)
        image = Image.open(io.BytesIO(downloaded_file))
        
        response = client.models.generate_content(
            model='gemini-3.5-flash-lite',
            contents=list((image, PROMPT))
        )
        bot.edit_message_text(
            chat_id=message.chat.id,
            message_id=wait_msg.message_id,
            text=response.text,
            parse_mode="Markdown"
        )
    except Exception as e:
        bot.send_message(chat_id=message.chat.id, text=f"⚠️ حدث خطأ مؤقت: {str(e)}")

if __name__ == "__main__":
    # تشغيل الخادم السحابي في الخلفية
    threading.Thread(target=run_web, daemon=True).start()
    print("✅ البوت السحابي يعمل الآن 24/7...")
    # حلقة تشغيل مستمرة تعيد الاتصال تلقائياً عند أي انقطاع
    while True:
        try:
            bot.infinity_polling(timeout=60, long_polling_timeout=60)
        except Exception as e:
            print(f"إعادة محاولة الاتصال بعد خطأ: {e}")
            time.sleep(5)
