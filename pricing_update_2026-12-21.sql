-- تحديث ثقة التسعير 2026-12-21
-- شغّل هذا الملف مرة واحدة في Supabase SQL Editor.
-- للتراجع: أعد تشغيل pricing.sql الأصلي (يعيد الأسعار) ثم احذف بنود REF-/ASPH- إن رغبت.
-- درجات الثقة: A مرجع رسمي (GASTAT) | B سعر سوق منشور موثق | C تقدير محلل

alter table public.price_catalog add column if not exists confidence text not null default 'C';
alter table public.price_catalog add column if not exists ref_url text not null default '';

-- بنود موثقة بمراجع منشورة في تدقيق 2026-12-21
update public.price_catalog set confidence='B', ref_url='https://shop.saudiceramics.com'
 where code in ('MAT-PORCELAIN60','MAT-CERAMIC60','MAT-PE-TANK2000');
update public.price_catalog set confidence='B', ref_url='https://www.saco.sa'
 where code in ('MAT-SPC','MAT-LAMINATE');
update public.price_catalog set confidence='B', ref_url='https://www.stats.gov.sa'
 where code in ('MAT-CABLE-4X25','MAT-CABLE-4X50');

-- ===== بنود مواد مرجعية (مرساة شهرية) — GASTAT نوفمبر 2026، أساس الضريبة غير مصرّح في النشرة =====
insert into public.price_catalog(code,category,name,spec,unit,material_cost,labor_cost,equipment_cost,market_low,market_fair,market_high,source,checked_at,is_active,confidence,ref_url) values
('REF-CEMENT-BLACK','مواد مرجعية','أسمنت أسود وطني 50كجم','توريد فقط؛ متوسط وطني شهري','كيس',15.69,0,0,14.90,15.69,16.50,'GASTAT متوسطات الأسعار نوفمبر 2026؛ أساس الضريبة غير مصرّح','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-CEMENT-WHITE','مواد مرجعية','أسمنت أبيض وطني 50كجم','توريد فقط؛ متوسط وطني شهري','كيس',38.00,0,0,36.10,38.00,39.90,'GASTAT نوفمبر 2026؛ أساس الضريبة غير مصرّح','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-GYPSUM-BAG','مواد مرجعية','جبس وطني 40كجم','توريد فقط','كيس',15.83,0,0,15.00,15.83,16.60,'GASTAT نوفمبر 2026','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-CONC-250','مواد مرجعية','خرسانة جاهزة عادية 250ك','توريد فقط دون ضخ','م³',191.78,0,0,182,191.78,202,'GASTAT نوفمبر 2026؛ أساس الضريبة غير مصرّح','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-CONC-350','مواد مرجعية','خرسانة جاهزة عادية 350ك','توريد فقط دون ضخ','م³',210.83,0,0,200,210.83,222,'GASTAT نوفمبر 2026','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-CONC-350R','مواد مرجعية','خرسانة جاهزة مقاومة 350ك','توريد فقط دون ضخ','م³',220.37,0,0,209,220.37,232,'GASTAT نوفمبر 2026','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-REBAR-12','مواد مرجعية','حديد تسليح وطني 12مم','توريد فقط؛ متوسط وطني شهري','طن',3119.91,0,0,2850,3119.91,3300,'GASTAT نوفمبر 2026؛ مدار الرياض 2730-2940 قبل الضريبة حسب الكمية','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-BLOCK-15','مواد مرجعية','بلوك أسود 15سم','توريد فقط؛ سعر الألف حبة','ألف حبة',1675,0,0,1590,1675,1760,'GASTAT نوفمبر 2026','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-BLOCK-20','مواد مرجعية','بلوك أسود 20سم','توريد فقط؛ سعر الألف حبة','ألف حبة',1740.09,0,0,1650,1740.09,1830,'GASTAT نوفمبر 2026','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-SAND-RED','مواد مرجعية','رمل أحمر','توريد فقط','م³',39.33,0,0,37,39.33,42,'GASTAT نوفمبر 2026','2026-11-30',true,'A','https://www.stats.gov.sa'),
('REF-SAND-MIX','مواد مرجعية','مخلوط رمل وبحص','توريد فقط','م³',53.48,0,0,50,53.48,57,'GASTAT نوفمبر 2026','2026-11-30',true,'A','https://www.stats.gov.sa')
on conflict (code) do update set category=excluded.category,name=excluded.name,spec=excluded.spec,unit=excluded.unit,
 material_cost=excluded.material_cost,market_low=excluded.market_low,market_fair=excluded.market_fair,market_high=excluded.market_high,
 source=excluded.source,checked_at=excluded.checked_at,is_active=true,confidence=excluded.confidence,ref_url=excluded.ref_url;

-- ===== أسفلت بالطن — موقع أسفلتي asphalty.com، أسعار يومية رُصدت 2026-12-21، أساس الضريبة غير مصرّح =====
insert into public.price_catalog(code,category,name,spec,unit,material_cost,labor_cost,equipment_cost,market_low,market_fair,market_high,source,checked_at,is_active,confidence,ref_url) values
('ASPH-TON-RIYADH','أسفلت وطرق','خلطة أسفلتية ساخنة — الرياض','سعر الطن اليومي؛ توريد من الخلاطة، النقل والفرش منفصلان','طن',190,0,0,180,190,211,'أسفلتي asphalty.com أسعار يومية 2026-12-21؛ أساس الضريبة غير مصرّح','2026-12-21',true,'B','https://asphalty.com/ar'),
('ASPH-TON-JEDDAH','أسفلت وطرق','خلطة أسفلتية ساخنة — جدة','سعر الطن اليومي؛ النقل والفرش منفصلان','طن',180,0,0,171,180,190,'أسفلتي 2026-12-21','2026-12-21',true,'B','https://asphalty.com/ar'),
('ASPH-TON-DAMMAM','أسفلت وطرق','خلطة أسفلتية ساخنة — الدمام','سعر الطن اليومي؛ النقل والفرش منفصلان','طن',209,0,0,198,209,220,'أسفلتي 2026-12-21','2026-12-21',true,'B','https://asphalty.com/ar'),
('ASPH-TON-TABUK','أسفلت وطرق','خلطة أسفلتية ساخنة — تبوك','سعر الطن اليومي؛ النقل والفرش منفصلان','طن',207,0,0,196,207,218,'أسفلتي 2026-12-21','2026-12-21',true,'B','https://asphalty.com/ar'),
('ASPH-TON-ABHA','أسفلت وطرق','خلطة أسفلتية ساخنة — أبها','سعر الطن اليومي؛ النقل والفرش منفصلان','طن',209,0,0,198,209,220,'أسفلتي 2026-12-21','2026-12-21',true,'B','https://asphalty.com/ar'),
('ASPH-TON-ARAR','أسفلت وطرق','خلطة أسفلتية ساخنة — عرعر','سعر الطن اليومي؛ النقل والفرش منفصلان','طن',211,0,0,200,211,222,'أسفلتي 2026-12-21','2026-12-21',true,'B','https://asphalty.com/ar'),
('ASPH-TON-HAIL','أسفلت وطرق','خلطة أسفلتية ساخنة — حائل','سعر الطن اليومي؛ النقل والفرش منفصلان','طن',209,0,0,198,209,220,'أسفلتي 2026-12-21','2026-12-21',true,'B','https://asphalty.com/ar'),
('ASPH-MC1-RIYADH','أسفلت وطرق','رش MC1 أساس — الرياض','سعر المتر المربع اليومي','م²',1.58,0,0,1.45,1.58,1.75,'أسفلتي 2026-12-21','2026-12-21',true,'B','https://asphalty.com/ar'),
('ASPH-RC2-RIYADH','أسفلت وطرق','رش RC2 ربط — الرياض','سعر المتر المربع اليومي','م²',1.58,0,0,1.45,1.58,1.75,'أسفلتي 2026-12-21','2026-12-21',true,'B','https://asphalty.com/ar')
on conflict (code) do update set name=excluded.name,spec=excluded.spec,unit=excluded.unit,
 material_cost=excluded.material_cost,market_low=excluded.market_low,market_fair=excluded.market_fair,market_high=excluded.market_high,
 source=excluded.source,checked_at=excluded.checked_at,is_active=true,confidence=excluded.confidence,ref_url=excluded.ref_url;

-- ===== تصحيح انحرافات مؤكدة من تدقيق 2026-12-21 (قبل الضريبة) =====
update public.price_catalog set market_low=5,market_fair=7,market_high=10,confidence='B',checked_at='2026-12-21',
 source='شركات تنظيف منشورة بالرياض 4-9 ر.س/م²؛ تدقيق 2026-12-21' where code='CLEAN-HANDOVER';
update public.price_catalog set market_low=400,market_fair=485,market_high=600,confidence='B',checked_at='2026-12-21',
 source='الخزف السعودي سخان 50ل 362-388 شامل الضريبة + تركيب 50-140؛ تدقيق 2026-12-21' where code='PL-WATER-HEATER';
update public.price_catalog set market_low=85,market_fair=110,market_high=150,confidence='B',checked_at='2026-12-21',
 source='موردو سلامة منشورون: توريد وتركيب 85-150 شاملًا؛ تدقيق 2026-12-21' where code='FIRE-EXT';
update public.price_catalog set market_low=40,market_fair=52,market_high=70,confidence='B',checked_at='2026-12-21',
 spec='توريد وسحب في مسار جاهز؛ الحفر والتكسير منفصلان',
 source='مشتق من كابلات الكتالوج الموثقة GASTAT ‏4×10 و4×25؛ تدقيق 2026-12-21' where code='EL-CABLE-4C16';
update public.price_catalog set market_low=1600,market_fair=1950,market_high=2400,confidence='B',checked_at='2026-12-21',
 source='أسعار متاجر سعودية سبليت 18 ألف + تركيب 1800-2600 شامل الضريبة؛ تدقيق 2026-12-21' where code='AC-SPLIT-18';
update public.price_catalog set market_low=2100,market_fair=2550,market_high=3100,confidence='B',checked_at='2026-12-21',
 source='أسعار متاجر سعودية سبليت 24 ألف؛ تدقيق 2026-12-21' where code='AC-SPLIT-24';
update public.price_catalog set market_low=48,market_fair=60,market_high=75,confidence='B',checked_at='2026-12-21',
 source='مقاولو تكييف رياض: نحاس مع عازل 55-80 حسب النوع؛ تدقيق 2026-12-21' where code='AC-COPPER';
update public.price_catalog set market_low=40,market_fair=48,market_high=65,confidence='B',checked_at='2026-12-21',
 source='موردو أرضيات رياض: بلاطات سجاد مادة من 45؛ تدقيق 2026-12-21' where code='MAT-CARPET-TILE';
update public.price_catalog set market_low=3,market_fair=6,market_high=10,confidence='B',checked_at='2026-12-21',
 source='شركات مكافحة منشورة: تجاري 5-8 ر.س/م²؛ تدقيق 2026-12-21' where code='TERMITE';
update public.price_catalog set market_low=38,market_fair=48,market_high=62,confidence='C',checked_at='2026-12-21',
 source='عروض مقاولين منشورة فوم 5سم 42-52؛ يحتاج عرض مقاول عزل فعلي؛ تدقيق 2026-12-21'
 where code in ('BM-PU-FOAM','BM-ROOF-WATERPROOF');
update public.price_catalog set market_low=90,market_fair=115,market_high=140,confidence='B',checked_at='2026-12-21',
 source='قاطع وجهين كناوف منشور 110-125؛ تدقيق 2026-12-21' where code='GYPSUM-PARTITION';
-- بند بورسلان مكرر بسعر شاذ (120 مقابل 63-67.5 لنظيريه): إيقاف لا حذف
update public.price_catalog set is_active=false,
 source='أوقف 2026-12-21: مكرر بسعر شاذ عن نظيريه BM-PORC-SUP وR26؛ لإعادة التفعيل اجعل is_active=true'
 where code='TILE-PORCELAIN';
-- ترحيل مخلفات R26 كان 2-3 أضعاف السوق: تصغير متناسب لكل الخيارات
update public.price_catalog set
 market_low=round(market_low*0.38,2),market_fair=round(market_fair*0.38,2),market_high=round(market_high*0.38,2),
 material_cost=round(material_cost*0.38,2),labor_cost=round(labor_cost*0.38,2),equipment_cost=round(equipment_cost*0.38,2),
 confidence='B',checked_at='2026-12-21',
 source='نقلة قلاب رياض 150-300 ر.س ≈ 9-25 ر.س/م³؛ صُحح 2026-12-21'
 where code like 'R26-%' and name like 'تحميل وترحيل مخلفات%';
-- إزالة بلاط R26 فوق نطاق السوق المنشور
update public.price_catalog set
 market_low=round(market_low*0.7,2),market_fair=round(market_fair*0.7,2),market_high=round(market_high*0.7,2),
 material_cost=round(material_cost*0.7,2),labor_cost=round(labor_cost*0.7,2),equipment_cost=round(equipment_cost*0.7,2),
 confidence='B',checked_at='2026-12-21',
 source='أدلة سوق منشورة إزالة بلاط 10-25 ر.س/م²؛ صُحح 2026-12-21'
 where code like 'R26-TILE-DEM-%';
