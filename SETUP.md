# 🤖 TradeFather Bot — دليل التثبيت الكامل

## 📋 المتطلبات
- Node.js 18+ (حمّله من nodejs.org)
- MySQL أو قاعدة بيانات سحابية (PlanetScale مجانية)
- حساب Telegram

---

## 🔑 الخطوة 1: احصل على Telegram Bot Token

1. افتح Telegram وابحث عن **@BotFather**
2. أرسل `/newbot`
3. اختر اسماً للبوت (مثل: TradeFather)
4. اختر username (مثل: tradefather_signals_bot)
5. **ستحصل على Token — احفظه بأمان ولا تشاركه مع أحد**

### إنشاء قناة Telegram:
1. أنشئ قناة جديدة في Telegram
2. أضف البوت كـ Admin في القناة
3. احصل على Channel ID:
   - أرسل رسالة للقناة
   - افتح: `https://api.telegram.org/bot<TOKEN>/getUpdates`
   - ابحث عن `"chat":{"id":` — هذا هو الـ ID (يبدأ بـ -)

---

## 🗄️ الخطوة 2: إعداد قاعدة البيانات

### خيار مجاني — PlanetScale:
1. اذهب إلى planetscale.com وسجّل مجاناً
2. أنشئ قاعدة بيانات جديدة
3. اضغط "Connect" واحصل على connection string
4. الرابط سيكون مثل: `mysql://user:pass@host/dbname`

### خيار محلي:
```bash
# تثبيت MySQL
sudo apt install mysql-server  # Linux
brew install mysql              # Mac

# إنشاء قاعدة البيانات
mysql -u root -p
CREATE DATABASE tradefather;
```

---

## ⚙️ الخطوة 3: إعداد المشروع

```bash
# 1. انسخ المشروع
git clone <repo> tradefather-bot
cd tradefather-bot

# 2. ثبّت المكتبات
npm install

# 3. انسخ ملف البيئة
cp .env.example .env

# 4. عدّل ملف .env بمحرر النصوص
nano .env
```

### ملء ملف .env:
```env
DATABASE_URL=mysql://user:password@host:3306/tradefather
JWT_SECRET=اكتب_هنا_أي_نص_عشوائي_طويل_جداً
TELEGRAM_BOT_TOKEN=ضع_token_البوت_هنا
TELEGRAM_CHANNEL_ID=-1001234567890
ADMIN_EMAIL=admin@tradefather.com
ADMIN_PASSWORD=كلمة_مرور_قوية
CLIENT_URL=http://localhost:5173
```

---

## 🚀 الخطوة 4: تشغيل المشروع

```bash
# إنشاء جداول قاعدة البيانات
npm run db:generate
npm run db:migrate

# تشغيل المشروع (للتطوير)
npm run dev
```

افتح المتصفح على: **http://localhost:5173**

---

## 🌐 الخطوة 5: النشر على الإنترنت (مجاناً)

### Railway.app (الأسهل):
1. اذهب إلى railway.app
2. اربط حساب GitHub
3. ارفع المشروع لـ GitHub
4. "Deploy from GitHub"
5. أضف متغيرات البيئة (.env) في إعدادات Railway

### Render.com:
1. اذهب إلى render.com
2. "New Web Service"
3. اربط المشروع من GitHub
4. Build Command: `npm run build`
5. Start Command: `npm start`

---

## 📱 كيف يعمل البوت

1. **تلقائياً** ينشئ إشارة كل 15 دقيقة
2. يرسلها للقناة فوراً
3. بعد انتهاء وقت الإشارة، يحدّث النتيجة
4. لوحة التحكم تعرض كل شيء في الوقت الحقيقي

---

## 🆘 مشاكل شائعة

| المشكلة | الحل |
|---------|------|
| خطأ في قاعدة البيانات | تأكد من DATABASE_URL صحيح |
| البوت لا يرسل | تأكد من TELEGRAM_BOT_TOKEN وأن البوت Admin في القناة |
| الموقع لا يفتح | تأكد من `npm run dev` يعمل بدون أخطاء |

---

## 📞 الدعم
إذا واجهت أي مشكلة، أرسل لي رسالة الخطأ وسأساعدك.
