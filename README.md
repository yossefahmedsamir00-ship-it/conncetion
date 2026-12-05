# بين قلبين | مساعدة على فهم المشاعر

موقع عربي بسيط يساعد شخصين على فهم مشاعرهم واتجاه العلاقة من خلال إجابات مستقلة، مع مشاركة اختيارية لملخص قصير فقط.

## المستودع والنشر

- Repository: https://github.com/yossefahmedsamir00-ship-it/conncetion
- Website: https://yossefahmedsamir00-ship-it.github.io/conncetion/
- Stack: HTML + CSS + Vanilla JavaScript + Supabase Auth + Supabase Postgres.
- النشر التلقائي مضاف في .github/workflows/pages.yml.

لتفعيل النشر أول مرة:
1. افتح Settings داخل المستودع.
2. افتح Pages.
3. من Build and deployment اختر GitHub Actions كمصدر.
4. افتح تبويب Actions وتأكد أن تشغيل Deploy static site to GitHub Pages انتهى بنجاح.

## ربط Supabase

1. اختر مشروع Supabase المطلوب.
2. من Authentication ثم Sign In / Providers فعّل Anonymous Sign-Ins.
3. افتح SQL Editor في المشروع، والصق محتوى supabase/schema.sql ثم نفّذه مرة واحدة.
4. من Settings ثم API Keys انسخ Project URL وPublishable key.
5. افتح supabase-config.js في GitHub وضع القيمتين:
   - url: رابط المشروع الذي ينتهي بـ supabase.co
   - publishableKey: المفتاح الذي يبدأ غالباً بـ sb_publishable_
6. احفظ التعديل. لا تستخدم service_role أو Secret key في المتصفح إطلاقاً.

ملاحظة: من إعدادات Data API تأكد أن schema public ظاهر للـ Data API. السكربت يضيف GRANT محدوداً لدور authenticated ويشغّل RLS على كل الجداول.

## الخصوصية

- كل شخص يسجل دخوله بحساب Supabase مجهول مرتبط بالمتصفح الحالي.
- اسم العرض الأول والسن ونوع العلاقة يظهروا للطرفين داخل نفس المساحة.
- إجابات الأسئلة الأصلية لا يقرأها إلا صاحبها.
- ملخص الاتجاه فقط لا يظهر للطرف الآخر إلا بعد الضغط على «مشاركة الملخص».
- كود الدعوة عشوائي عالي العشوائية، يُخزن كـ SHA-256 hash في قاعدة البيانات، وتنتهي صلاحيته بعد 7 أيام.
- لا تدخلوا أسماء كاملة أو أرقام تليفونات أو عناوين أو معلومات شديدة الخصوصية.
- استخدموا نفس المتصفح والجهاز للحساب المجهول؛ مسح بيانات المتصفح أو تغيير الجهاز قد يمنع استعادة الجلسة.

## ملاحظات مهمة

الموقع لا يكشف النوايا ولا يعمل ككاشف كذب أو تشخيص نفسي. القراءة انعكاس لإجابات الشخص في اللحظة الحالية، وليست دليلاً على حقيقة مشاعر الطرف الآخر. الحوار المباشر واحترام الحدود أهم من أي نتيجة آلية.

## ملفات المشروع

- index.html: بنية الموقع والواجهات.
- style.css: التصميم المتجاوب.
- app.js: الجلسات والأسئلة والقراءة والمشاركة الاختيارية.
- supabase-config.js: رابط Supabase والمفتاح العام فقط.
- supabase/schema.sql: الجداول وسياسات Row Level Security والدالة الآمنة للانضمام.
