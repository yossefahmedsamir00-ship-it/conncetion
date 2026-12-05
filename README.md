# بين قلبين | مساحة لفهم المشاعر

موقع عربي يساعد شخصين على فهم مشاعرهم واتجاه العلاقة من خلال إجابات مستقلة، مع مشاركة اختيارية لملخص قصير فقط.

## المستودع والنشر

- Repository: https://github.com/yossefahmedsamir00-ship-it/conncetion
- Website: https://yossefahmedsamir00-ship-it.github.io/conncetion/
- Stack: HTML + CSS + Vanilla JavaScript + Supabase Auth + Supabase Postgres.
- النشر التلقائي مضاف في `.github/workflows/pages.yml`.

لتفعيل GitHub Pages أول مرة:
1. افتح [إعدادات Pages للمستودع](https://github.com/yossefahmedsamir00-ship-it/conncetion/settings/pages).
2. من Build and deployment اختر GitHub Actions كمصدر ثم احفظ.
3. افتح [آخر تشغيل للـ Workflow](https://github.com/yossefahmedsamir00-ship-it/conncetion/actions/workflows/pages.yml) وأعد تشغيله بعد التفعيل إذا لم يبدأ تلقائيًا.

ملاحظة: تكامل GitHub الحالي لا يملك صلاحية إنشاء Pages site تلقائيًا؛ لازم تفعيل المصدر مرة واحدة من إعدادات المستودع. قبل التفعيل، رابط Pages لن يكون منشورًا.

## Supabase المتصل

المشروع المستخدم: `kndqyctegqypvxzdydcy` (eu-central-2).

ملف `supabase-config.js` يحتوي Project URL وPublishable key فقط. المفتاح ده مخصص للاستخدام في Browser، ومافيهوش service_role أو Secret key.

### خطوة مطلوبة في Dashboard

فعّل Anonymous Sign-Ins:
1. افتح [Authentication Providers في مشروع Supabase](https://supabase.com/dashboard/project/kndqyctegqypvxzdydcy/auth/providers).
2. فعّل Anonymous Sign-Ins من إعدادات Sign In methods.
3. احفظ الإعدادات.

الموقع يستخدم Supabase Anonymous Auth عشان كل متصفح يبقى له user ID، وبكده RLS تقدر تفصل إجابات الطرفين. فقدان بيانات المتصفح أو تغيير الجهاز ممكن يفقد المستخدم الجلسة المجهولة؛ مفيش استعادة تلقائية للحساب.

### الجداول

الملف `supabase/schema.sql` اتطبق على المشروع وبيحتوي:
- `love_sessions`
- `love_participants`
- `love_answers`
- `love_shared_results`

كل الجداول عليها RLS. إجابات الأسئلة لا يقرأها إلا صاحبها. الطرف التاني لا يرى إلا الملخص بعد موافقة صاحبه. صلاحيات الدور `anon` اتشالت من جداول الموقع، والوصول للبيانات يكون بعد تسجيل الدخول المجهول بدور `authenticated` وتطبيق سياسات RLS.

ملاحظة: المشروع ده فيه بالفعل جداول تانية لتطبيق مختلف (`products`, `orders`, `messages`, وغيرها). الموقع بيستخدم جداول مستقلة بأسماء `love_*` وما بيغيرش بيانات التطبيق التاني.

## الخصوصية والاستخدام

- استخدم الاسم الأول فقط، وما تكتبوش أسماء كاملة أو أرقام تليفونات أو عناوين أو أسرار حساسة.
- السن بيتخزن كرقم صحيح، ولازم يكون 13 سنة أو أكثر.
- كود الدعوة عشوائي عالي العشوائية، وبيُحفظ كـ SHA-256 hash فقط في قاعدة البيانات، وصلاحيته 7 أيام.
- إجابات كل شخص خاصة به، والملخص اختياري ويمكن إلغاء مشاركته.
- ننصح بتفعيل CAPTCHA/Cloudflare Turnstile للحد من إساءة استخدام إنشاء الحسابات المجهولة.
- لا تدخلوا أي معلومات حساسة؛ استخدموا نفس الجهاز والمتصفح للاحتفاظ بالجلسة المجهولة.

الموقع لا يكشف النوايا ولا يعمل ككاشف كذب أو تشخيص نفسي. القراءة انعكاس لإجابات الشخص في الوقت الحالي، وليست دليلًا على حقيقة مشاعر الطرف الآخر. الحوار المباشر واحترام الحدود أهم من أي نتيجة آلية.

## الملفات

- `index.html`: واجهة الموقع.
- `style.css`: التصميم المتجاوب.
- `app.js`: الجلسات والأسئلة والتحليل والمشاركة.
- `supabase-config.js`: إعدادات Supabase العامة.
- `supabase/schema.sql`: الجداول وسياسات RLS ودالة الدعوة.
