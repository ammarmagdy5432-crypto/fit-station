import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FileText, ShieldCheck, Truck, CreditCard, MessageCircle } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { INSTAPAY_NUMBER, WHATSAPP_NUMBER } from '../lib/api';

const POLICIES = {
  privacy: {
    icon: ShieldCheck,
    titleAr: 'سياسة الخصوصية',
    titleEn: 'Privacy Policy',
    updatedAr: 'آخر تحديث: ديسمبر 2026',
    updatedEn: 'Last updated: December 2026',
    sections: [
      {
        hAr: '1. البيانات التي نجمعها',
        hEn: '1. Information We Collect',
        pAr: 'نجمع فقط البيانات اللازمة لتجهيز وتوصيل طلباتك وإدارة اشتراكاتك: الاسم، رقم الهاتف، عنوان التوصيل، سجل الطلبات، وإيصالات تحويل إنستا باي عند الاشتراك في الباقات.',
        pEn: 'We collect only the information required to prepare and deliver your orders and manage your subscriptions: full name, phone number, delivery address, order history, and InstaPay receipts when subscribing.',
      },
      {
        hAr: '2. حماية إيصالات الدفع والبيانات',
        hEn: '2. Payment Proof & Data Security',
        pAr: 'تُحفظ كلمات المرور بتشفير آمن، وتُخزَّن صور إيصالات إنستا باي في مساحة خاصة لا يطّلع عليها إلا مسؤولو الإدارة المصرح لهم للتحقق من الدفع فقط.',
        pEn: 'Passwords are securely hashed, and InstaPay confirmation screenshots are stored privately and accessible only to authorized Fit Station administrators for verification.',
      },
      {
        hAr: '3. عدم مشاركة البيانات',
        hEn: '3. No Third-Party Selling',
        pAr: 'لا نقوم ببيع أو مشاركة بياناتك الشخصية مع أي أطراف تسويقية خارجية، وتُستخدم بيانات التواصل فقط لتأكيد الطلبات والتوصيل وإشعارات اشتراكك.',
        pEn: 'We never sell or share your personal data with third-party marketers. Contact details are used strictly for order confirmation, delivery, and subscription updates.',
      },
    ],
  },
  terms: {
    icon: FileText,
    titleAr: 'الشروط والأحكام',
    titleEn: 'Terms & Conditions',
    updatedAr: 'آخر تحديث: ديسمبر 2026',
    updatedEn: 'Last updated: December 2026',
    sections: [
      {
        hAr: '1. الطلبات والأسعار',
        hEn: '1. Orders & Pricing',
        pAr: 'جميع الأسعار المعروضة بالجنيه المصري (EGP) وتشمل المكونات القياسية الموضحة في صفحة كل وجبة. يمكن للعملاء طلب الوجبات الفردية كزائر بدون إنشاء حساب.',
        pEn: 'All prices are displayed in Egyptian Pounds (EGP) and cover the standard portion listed on each meal page. Individual meals may be ordered as a guest without creating an account.',
      },
      {
        hAr: '2. سياسة تخصيص الكميات (الجرامات)',
        hEn: '2. Portion Customization Rules',
        pAr: 'يمكنك زيادة كمية الأرز (+15 ج.م)، الدجاج (+30 ج.م)، اللحم (+40 ج.م)، أو الخضار (+12.5 ج.م) لكل 50 جراماً إضافياً. تقليل أي مكون عن الكمية القياسية لا يخفض سعر الوجبة الأساسي، ولا يتم احتساب أي تكلفة إلا على الإضافات التي تختارها فقط.',
        pEn: 'You may add extra Rice (+15 EGP), Chicken (+30 EGP), Beef (+40 EGP), or Vegetables (+12.5 EGP) per +50g increment. Reducing an ingredient below the standard portion does not lower the base meal price, and you are never billed for unselected extras.',
      },
      {
        hAr: '3. الشفافية الغذائية',
        hEn: '3. Nutritional Transparency',
        pAr: 'تُوزن البروتينات في فيت ستيشن بعد التسوية (190 جم دجاج أو 130–170 جم لحم) وفقاً لمعايير المنيو الرسمي، مع توضيح السعرات والماكروز التقريبية لكل وجبة.',
        pEn: 'Proteins at Fit Station are weighed post-cooking (190g chicken or 130–170g beef) per official menu standards, with transparent calorie and macro information shown per meal.',
      },
    ],
  },
  subscription: {
    icon: CreditCard,
    titleAr: 'سياسة الاشتراكات والدفع عبر إنستا باي',
    titleEn: 'Subscription & InstaPay Policy',
    updatedAr: 'آخر تحديث: ديسمبر 2026',
    updatedEn: 'Last updated: December 2026',
    sections: [
      {
        hAr: '1. نظام أرصدة الوجبات المرن (30 يوماً)',
        hEn: '1. Flexible 30-Day Meal Credits',
        pAr: 'تعتمد اشتراكات فيت ستيشن على أرصدة وجبات مرنة صالحة لمدة 30 يوماً من تاريخ التفعيل. لا يوجد إلزام بتوصيل يومي — يمكنك الطلب وقتما تشاء وتقسيم أرصدتك على عدة طلبات، حيث تخصم كل وجبة رصيداً واحداً فقط.',
        pEn: 'Fit Station subscriptions work through flexible meal credits valid for 30 days from activation. There is no mandatory daily delivery — order whenever you want across multiple orders, with 1 meal deducting 1 credit.',
      },
      {
        hAr: '2. التحقق اليدوي من تحويل إنستا باي',
        hEn: '2. Manual InstaPay Verification',
        pAr: `يتم التحويل عبر إنستا باي على الرقم الرسمي (${INSTAPAY_NUMBER}) ورفع صورة الإيصال من حسابك. لا يتم تفعيل الاشتراك تلقائياً؛ تقوم الإدارة بمراجعة الإيصال وتفعيل الرصيد وإرسال إشعار فوري داخل لوحة التحكم.`,
        pEn: `Transfers are made via InstaPay to our official number (${INSTAPAY_NUMBER}) with receipt upload from your account. Subscriptions never auto-activate; our admin team verifies the receipt, activates your credits, and notifies you in your dashboard.`,
      },
      {
        hAr: '3. الإضافات مع أرصدة الاشتراك وسجل التدقيق',
        hEn: '3. Customizations & Audit Transparency',
        pAr: 'عند استخدام رصيد الاشتراك، يغطي الرصيد الوجبة القياسية، ويُدفع نقداً تكلفة الإضافات الاختيارية فقط إن وُجدت. كما تُسجَّل جميع حركات الأرصدة في سجل تدقيق آمن لضمان حق العميل.',
        pEn: 'When redeeming credits, 1 credit covers the standard meal while any optional extra grams are billed separately. All credit balances and adjustments are tracked transparently in an immutable audit trail.',
      },
    ],
  },
  delivery: {
    icon: Truck,
    titleAr: 'سياسة التوصيل والإلغاء والاسترجاع',
    titleEn: 'Delivery, Cancellation & Refund Policy',
    updatedAr: 'آخر تحديث: ديسمبر 2026',
    updatedEn: 'Last updated: December 2026',
    sections: [
      {
        hAr: '1. التحضير الطازج والتوصيل',
        hEn: '1. Fresh Preparation & Delivery',
        pAr: 'تُحضَّر جميع وجبات فيت ستيشن طازجة يومياً فور تأكيد الطلب لضمان أعلى جودة وطعم وقيمة غذائية. يتم تأكيد موعد التوصيل عبر الهاتف أو واتساب.',
        pEn: 'All Fit Station meals are cooked fresh daily upon confirmation to guarantee peak quality, flavor, and nutrition. Delivery windows are coordinated via phone or WhatsApp.',
      },
      {
        hAr: '2. تعديل أو إلغاء الطلب',
        hEn: '2. Order Modifications & Cancellation',
        pAr: 'يمكنك طلب تعديل أو إلغاء الطلب قبل بدء مرحلة التحضير في المطبخ بالتواصل المباشر معنا عبر واتساب مع ذكر رقم الطلب.',
        pEn: 'Orders may be modified or cancelled prior to kitchen preparation by contacting our WhatsApp support team with your order number.',
      },
      {
        hAr: '3. ضمان الجودة والاسترجاع',
        hEn: '3. Quality Guarantee & Refunds',
        pAr: 'بسبب طبيعة الوجبات الغذائية الطازجة، لا يمكن استرجاع الوجبات بعد الاستلام إلا في حالة وجود خطأ في الطلب أو مشكلة في الجودة — وفي هذه الحالة نلتزم فوراً باستبدال الوجبة أو تعويض الرصيد.',
        pEn: 'Due to the perishable nature of fresh food, delivered meals are non-returnable unless there is an order error or quality issue — in which case we immediately replace the meal or restore your credit.',
      },
    ],
  },
};

export default function LegalPage({ type = 'privacy' }) {
  const { pick } = useI18n();
  const location = useLocation();
  const policy = POLICIES[type] || POLICIES.privacy;
  const Icon = policy.icon;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const navTabs = [
    { to: '/privacy', id: 'privacy', ar: 'الخصوصية', en: 'Privacy' },
    { to: '/terms', id: 'terms', ar: 'الشروط والأحكام', en: 'Terms' },
    { to: '/subscription-policy', id: 'subscription', ar: 'الاشتراكات وإنستا باي', en: 'Subscriptions' },
    { to: '/delivery-refund', id: 'delivery', ar: 'التوصيل والاسترجاع', en: 'Delivery & Refund' },
  ];

  return (
    <main className="min-h-screen bg-[#F7F8F5] pb-20">
      <section className="bg-[#0A0E0C] text-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#129442]/20 border border-[#78C832]/30 text-[#78C832] text-xs font-bold">
            <Icon className="w-4 h-4" />
            <span>FIT STATION LEGAL</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
            {pick(policy.titleAr, policy.titleEn)}
          </h1>
          <p className="text-xs text-neutral-400">{pick(policy.updatedAr, policy.updatedEn)}</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Quick Policy Switcher */}
        <div className="flex flex-wrap gap-2">
          {navTabs.map((tab) => (
            <Link
              key={tab.id}
              to={tab.to}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                type === tab.id
                  ? 'bg-[#129442] text-white'
                  : 'bg-white border border-neutral-200 text-[#5A665F] hover:border-[#129442]'
              }`}
            >
              {pick(tab.ar, tab.en)}
            </Link>
          ))}
        </div>

        {/* Policy Body */}
        <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-9 space-y-7 shadow-xs">
          {policy.sections.map((s, idx) => (
            <div key={idx} className="space-y-2">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#111814]">
                {pick(s.hAr, s.hEn)}
              </h2>
              <p className="text-sm sm:text-base text-[#5A665F] leading-relaxed">
                {pick(s.pAr, s.pEn)}
              </p>
            </div>
          ))}

          <div className="pt-5 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-[#5A665F]">
              {pick('لديك أي استفسار حول السياسات؟ تواصل معنا مباشرة:', 'Have questions about our policies? Reach out directly:')}
            </span>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#20bd5b] text-white text-xs font-bold"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp (01147179049)</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
