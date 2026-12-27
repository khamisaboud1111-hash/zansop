import { translations, type Language, type TranslationKey } from './translations'

// Additional marketplace and messaging phrases. Shared dictionary keys are
// preferred when an identical English label is available.
const additional: Record<string, [fr: string, ar: string]> = {
  "Discover": [
    "Découvrir",
    "اكتشف"
  ],
  "Shop by area": [
    "Magasins par zone",
    "المتاجر حسب المنطقة"
  ],
  "Filter by store location. Choose your delivery address at checkout.": [
    "Filtrez par emplacement du magasin. Choisissez votre adresse à la commande.",
    "صفِّ حسب موقع المتجر. اختر عنوان التسليم عند الدفع."
  ],
  "Explore stores on the map": [
    "Explorer les magasins sur la carte",
    "استكشف المتاجر على الخريطة"
  ],
  "All Zanzibar": [
    "Tout Zanzibar",
    "كل زنجبار"
  ],
  "Show feed": [
    "Afficher le fil",
    "عرض المنشورات"
  ],
  "Show grid": [
    "Afficher la grille",
    "عرض الشبكة"
  ],
  "Could not load products.": [
    "Impossible de charger les produits.",
    "تعذر تحميل المنتجات."
  ],
  "No items available here right now.": [
    "Aucun article disponible ici pour le moment.",
    "لا توجد منتجات متاحة هنا حالياً."
  ],
  "Clear filters": [
    "Effacer les filtres",
    "مسح عوامل التصفية"
  ],
  "Stores": [
    "Magasins",
    "المتاجر"
  ],
  "More products": [
    "Plus de produits",
    "المزيد من المنتجات"
  ],
  "Start selling": [
    "Commencer à vendre",
    "ابدأ البيع"
  ],
  "Next photo": [
    "Photo suivante",
    "الصورة التالية"
  ],
  "Previous photo": [
    "Photo précédente",
    "الصورة السابقة"
  ],
  "Review order": [
    "Vérifier la commande",
    "مراجعة الطلب"
  ],
  "Your bag is empty": [
    "Votre panier est vide",
    "سلتك فارغة"
  ],
  "Browse the market and add the products you need.": [
    "Explorez le marché et ajoutez les produits dont vous avez besoin.",
    "تصفح السوق وأضف المنتجات التي تحتاج إليها."
  ],
  "Browse products": [
    "Parcourir les produits",
    "تصفح المنتجات"
  ],
  "Your bag": [
    "Votre panier",
    "سلتك"
  ],
  "items": [
    "articles",
    "عناصر"
  ],
  "Checkout one store at a time": [
    "Commander dans un magasin à la fois",
    "اطلب من متجر واحد في كل مرة"
  ],
  "Your other stores will stay in your bag. Each store has its own delivery.": [
    "Les autres produits resteront dans votre panier. Chaque magasin a sa propre livraison.",
    "ستبقى منتجات المتاجر الأخرى في سلتك. لكل متجر توصيله الخاص."
  ],
  "Store": [
    "Magasin",
    "متجر"
  ],
  "Decrease quantity": [
    "Diminuer la quantité",
    "تقليل الكمية"
  ],
  "Increase quantity": [
    "Augmenter la quantité",
    "زيادة الكمية"
  ],
  "Remove": [
    "Retirer",
    "إزالة"
  ],
  "Subtotal before delivery": [
    "Sous-total avant livraison",
    "المجموع قبل التوصيل"
  ],
  "Continue to checkout": [
    "Passer à la commande",
    "متابعة الطلب"
  ],
  "Bag overview": [
    "Récapitulatif du panier",
    "ملخص السلة"
  ],
  "All items": [
    "Tous les articles",
    "جميع العناصر"
  ],
  "Delivery costs and the final total are confirmed for each store at checkout.": [
    "Les frais de livraison et le total sont confirmés pour chaque magasin à la commande.",
    "تُؤكد رسوم التوصيل والإجمالي لكل متجر عند الطلب."
  ],
  "Enter a valid value.": [
    "Saisissez une valeur valide.",
    "أدخل قيمة صحيحة."
  ],
  "Where should we deliver?": [
    "Où devons-nous livrer ?",
    "أين تريد التوصيل؟"
  ],
  "Confirm the delivery destination and the person receiving your order.": [
    "Confirmez le lieu de livraison et la personne qui recevra la commande.",
    "أكد مكان التسليم والشخص الذي سيستلم الطلب."
  ],
  "Delivery zone": [
    "Zone de livraison",
    "منطقة التوصيل"
  ],
  "Choose zone": [
    "Choisir la zone",
    "اختر المنطقة"
  ],
  "Address and nearby landmark": [
    "Adresse et point de repère proche",
    "العنوان وأقرب معلم"
  ],
  "For example: Mkunazini, near the market": [
    "Par exemple : Mkunazini, près du marché",
    "مثلاً: مكونازيني قرب السوق"
  ],
  "Recipient name": [
    "Nom du destinataire",
    "اسم المستلم"
  ],
  "Delivery instructions (optional)": [
    "Instructions de livraison (facultatif)",
    "تعليمات التوصيل (اختياري)"
  ],
  "For example: call on arrival": [
    "Par exemple : appelez à l’arrivée",
    "مثلاً: اتصل عند الوصول"
  ],
  "Save these details for future orders": [
    "Enregistrer ces informations pour les prochaines commandes",
    "احفظ هذه البيانات للطلبات القادمة"
  ],
  "Confirm delivery address": [
    "Confirmer l’adresse de livraison",
    "تأكيد عنوان التسليم"
  ],
  "The total changed. Review the updated price and confirm again.": [
    "Le total a changé. Vérifiez le nouveau prix et confirmez de nouveau.",
    "تغير الإجمالي. راجع السعر المحدث وأكد مجدداً."
  ],
  "Order saved. You can retry payment from your order.": [
    "Commande enregistrée. Vous pouvez réessayer de payer depuis votre commande.",
    "تم حفظ الطلب. يمكنك إعادة محاولة الدفع من صفحة الطلب."
  ],
  "Cash on delivery": [
    "Paiement à la livraison",
    "الدفع عند الاستلام"
  ],
  "Mobile money / card": [
    "Paiement mobile / carte",
    "الدفع عبر الهاتف / البطاقة"
  ],
  "Preparing your order…": [
    "Préparation de votre commande…",
    "جارٍ إعداد طلبك…"
  ],
  "Choose a store": [
    "Choisir un magasin",
    "اختر متجراً"
  ],
  "Orders are delivered from one store at a time.": [
    "Les commandes sont livrées depuis un seul magasin à la fois.",
    "يتم توصيل الطلب من متجر واحد في كل مرة."
  ],
  "Return to bag": [
    "Retour au panier",
    "العودة إلى السلة"
  ],
  "Back to cart": [
    "Retour au panier",
    "العودة إلى السلة"
  ],
  "Confirm order": [
    "Confirmer la commande",
    "تأكيد الطلب"
  ],
  "Review your details before you order.": [
    "Vérifiez vos informations avant de commander.",
    "راجع بياناتك قبل الطلب."
  ],
  "Deliver to": [
    "Livrer à",
    "التوصيل إلى"
  ],
  "Ready": [
    "Prêt",
    "جاهز"
  ],
  "Add a delivery address": [
    "Ajouter une adresse de livraison",
    "إضافة عنوان تسليم"
  ],
  "Confirm where the rider should meet you.": [
    "Confirmez où le livreur doit vous retrouver.",
    "أكد مكان لقاء عامل التوصيل."
  ],
  "Change": [
    "Modifier",
    "تغيير"
  ],
  "Add": [
    "Ajouter",
    "إضافة"
  ],
  "Deliver to your address": [
    "Livrer à votre adresse",
    "التوصيل إلى عنوانك"
  ],
  "Select an address for delivery cost": [
    "Choisissez une adresse pour connaître les frais de livraison",
    "اختر عنواناً لمعرفة رسوم التوصيل"
  ],
  "Pay when your order arrives": [
    "Payer à la réception",
    "ادفع عند وصول الطلب"
  ],
  "Secure hosted payment": [
    "Paiement sécurisé hébergé",
    "دفع آمن عبر مزود الدفع"
  ],
  "Your items": [
    "Vos articles",
    "منتجاتك"
  ],
  "Edit bag": [
    "Modifier le panier",
    "تعديل السلة"
  ],
  "Price details": [
    "Détail des prix",
    "تفاصيل السعر"
  ],
  "Add delivery address": [
    "Ajouter une adresse de livraison",
    "إضافة عنوان تسليم"
  ],
  "Order & pay": [
    "Commander et payer",
    "اطلب وادفع"
  ],
  "The displayed total is confirmed before ordering. Online payments are verified by the provider.": [
    "Le total affiché est confirmé avant la commande. Le prestataire vérifie les paiements en ligne.",
    "يُؤكد الإجمالي المعروض قبل الطلب. يتحقق مزود الدفع من المدفوعات الإلكترونية."
  ],
  "Add address": [
    "Ajouter une adresse",
    "إضافة عنوان"
  ],
  "Choose payment method": [
    "Choisir le mode de paiement",
    "اختر طريقة الدفع"
  ],
  "Change your choice any time before confirming your order.": [
    "Modifiez votre choix à tout moment avant de confirmer la commande.",
    "يمكنك تغيير اختيارك قبل تأكيد الطلب."
  ],
  "Pay on arrival.": [
    "Payez à la réception.",
    "ادفع عند الاستلام."
  ],
  "Continue to the secure payment provider.": [
    "Continuer vers le prestataire de paiement sécurisé.",
    "تابع إلى مزود الدفع الآمن."
  ],
  "Contact us": [
    "Nous contacter",
    "اتصل بنا"
  ],
  "Need help with an order, account or store? Choose a contact method below.": [
    "Besoin d’aide pour une commande, un compte ou un magasin ? Choisissez un moyen de contact ci-dessous.",
    "هل تحتاج إلى مساعدة بشأن طلب أو حساب أو متجر؟ اختر وسيلة الاتصال أدناه."
  ],
  "Call": [
    "Appeler",
    "اتصال"
  ],
  "Email": [
    "E-mail",
    "البريد الإلكتروني"
  ],
  "Location": [
    "Emplacement",
    "الموقع"
  ],
  "Prepare an email": [
    "Préparer un e-mail",
    "إعداد رسالة بريد إلكتروني"
  ],
  "We’ll open your email application. Review and send the message there.": [
    "Nous ouvrirons votre messagerie. Relisez et envoyez le message depuis celle-ci.",
    "سنفتح تطبيق البريد الإلكتروني لديك. راجع الرسالة وأرسلها من هناك."
  ],
  "Order support": [
    "Assistance commande",
    "مساعدة الطلبات"
  ],
  "Check your email application. Your message has not been sent yet.": [
    "Vérifiez votre messagerie. Votre message n’a pas encore été envoyé.",
    "تحقق من تطبيق البريد الإلكتروني. لم تُرسل رسالتك بعد."
  ],
  "Open email draft": [
    "Ouvrir le brouillon d’e-mail",
    "فتح مسودة البريد الإلكتروني"
  ],
  "Quick help": [
    "Aide rapide",
    "مساعدة سريعة"
  ],
  "Track your orders": [
    "Suivre vos commandes",
    "تتبع طلباتك"
  ],
  "Delivery and fees": [
    "Livraison et frais",
    "التوصيل والرسوم"
  ],
  "Returns": [
    "Retours",
    "المرتجعات"
  ],
  "Delivery and shipping": [
    "Livraison et expédition",
    "التوصيل والشحن"
  ],
  "Check our available delivery zones, estimated fees and delivery times.": [
    "Consultez nos zones de livraison, frais estimés et délais.",
    "اطلع على مناطق التوصيل والرسوم والمدة المقدرة."
  ],
  "Delivery by zone": [
    "Livraison par zone",
    "التوصيل حسب المنطقة"
  ],
  "Loading fees…": [
    "Chargement des frais…",
    "جارٍ تحميل الرسوم…"
  ],
  "Delivery rates are unavailable.": [
    "Les tarifs de livraison sont indisponibles.",
    "أسعار التوصيل غير متاحة."
  ],
  "No delivery zones are currently available.": [
    "Aucune zone de livraison n’est actuellement disponible.",
    "لا توجد مناطق توصيل متاحة حالياً."
  ],
  "Days": [
    "Jours",
    "أيام"
  ],
  "Fee": [
    "Frais",
    "الرسوم"
  ],
  "Your final delivery fee is confirmed at checkout before placing your order.": [
    "Vos frais de livraison définitifs sont confirmés avant de commander.",
    "تُؤكد رسوم التوصيل النهائية قبل تقديم الطلب."
  ],
  "Track your order": [
    "Suivre votre commande",
    "تتبع طلبك"
  ],
  "Check the status of your delivery from your account.": [
    "Consultez le statut de votre livraison depuis votre compte.",
    "تحقق من حالة التوصيل من حسابك."
  ],
  "My orders": [
    "Mes commandes",
    "طلباتي"
  ],
  "Delivery problem?": [
    "Un problème de livraison ?",
    "مشكلة في التوصيل؟"
  ],
  "Contact us if your order is delayed, damaged or missing.": [
    "Contactez-nous si votre commande est en retard, endommagée ou manquante.",
    "اتصل بنا إذا تأخر طلبك أو تضرر أو لم يصلك."
  ],
  "Contact support": [
    "Contacter l’assistance",
    "اتصل بالدعم"
  ],
  "Notification could not be updated. Try again.": [
    "Impossible de mettre à jour la notification. Réessayez.",
    "تعذر تحديث الإشعار. حاول مجدداً."
  ],
  "Unable to load notifications.": [
    "Impossible de charger les notifications.",
    "تعذر تحميل الإشعارات."
  ],
  "Mark as read": [
    "Marquer comme lu",
    "وضع علامة كمقروء"
  ],
  "Online payment": [
    "Paiement en ligne",
    "الدفع الإلكتروني"
  ],
  "Payment unverified": [
    "Paiement non vérifié",
    "الدفع غير مؤكد"
  ],
  "Unable to load orders": [
    "Impossible de charger les commandes",
    "تعذر تحميل الطلبات"
  ],
  "Sold out": [
    "Épuisé",
    "نفد المخزون"
  ],
  "Delivery unavailable": [
    "Livraison indisponible",
    "التوصيل غير متاح"
  ],
  "View bag": [
    "Voir le panier",
    "عرض السلة"
  ],
  "Add to bag": [
    "Ajouter au panier",
    "أضف إلى السلة"
  ],
  "Added. Continue to your shopping bag.": [
    "Ajouté. Accédez à votre panier.",
    "تمت الإضافة. تابع إلى سلتك."
  ],
  "Reset": [
    "Réinitialiser",
    "إعادة ضبط"
  ],
  "Category": [
    "Catégorie",
    "الفئة"
  ],
  "Price (TZS)": [
    "Prix (TZS)",
    "السعر (شلن تنزاني)"
  ],
  "Min": [
    "Min.",
    "الحد الأدنى"
  ],
  "Minimum price": [
    "Prix minimum",
    "أقل سعر"
  ],
  "Max": [
    "Max.",
    "الحد الأقصى"
  ],
  "Maximum price": [
    "Prix maximum",
    "أعلى سعر"
  ],
  "Apply": [
    "Appliquer",
    "تطبيق"
  ],
  "In stock only": [
    "En stock uniquement",
    "المتوفر في المخزون فقط"
  ],
  "All products": [
    "Tous les produits",
    "جميع المنتجات"
  ],
  "Loading…": [
    "Chargement…",
    "جارٍ التحميل…"
  ],
  "products": [
    "produits",
    "منتجات"
  ],
  "Popular": [
    "Populaires",
    "رائجة"
  ],
  "Filter products": [
    "Filtrer les produits",
    "تصفية المنتجات"
  ],
  "Choose a category, price, and availability.": [
    "Choisissez la catégorie, le prix et la disponibilité.",
    "اختر الفئة والسعر والتوفر."
  ],
  "Show results": [
    "Afficher les résultats",
    "عرض النتائج"
  ],
  "Unable to load products": [
    "Impossible de charger les produits",
    "تعذر تحميل المنتجات"
  ],
  "No matching products": [
    "Aucun produit correspondant",
    "لا توجد منتجات مطابقة"
  ],
  "Try a different search or category.": [
    "Essayez une autre recherche ou catégorie.",
    "جرب بحثاً أو فئة أخرى."
  ],
  "Browse all": [
    "Tout parcourir",
    "تصفح الكل"
  ],
  "All Sellers": [
    "Tous les vendeurs",
    "جميع البائعين"
  ],
  "Browse approved shops on Zanshop": [
    "Explorez les magasins approuvés sur Zanshop",
    "تصفح المتاجر المعتمدة على زانشوب"
  ],
  "Search sellers...": [
    "Rechercher des magasins…",
    "ابحث عن المتاجر…"
  ],
  "Rating: High": [
    "Note : élevée",
    "التقييم: الأعلى"
  ],
  "Most Sales": [
    "Meilleures ventes",
    "الأكثر مبيعاً"
  ],
  "Unable to load stores": [
    "Impossible de charger les magasins",
    "تعذر تحميل المتاجر"
  ],
  "No sellers found": [
    "Aucun vendeur trouvé",
    "لم يتم العثور على بائعين"
  ],
  "Choose JPG, PNG or WebP up to 5 MB": [
    "Choisissez JPG, PNG ou WebP (5 Mo maximum)",
    "اختر JPG أو PNG أو WebP بحجم لا يتجاوز 5 ميغابايت"
  ],
  "Enter a valid name": [
    "Saisissez un nom valide",
    "أدخل اسماً صحيحاً"
  ],
  "Enter a valid Tanzanian phone number": [
    "Saisissez un numéro de téléphone tanzanien valide",
    "أدخل رقم هاتف تنزانياً صحيحاً"
  ],
  "Enter your current password": [
    "Saisissez votre mot de passe actuel",
    "أدخل كلمة مرورك الحالية"
  ],
  "Use at least 8 characters": [
    "Utilisez au moins 8 caractères",
    "استخدم 8 أحرف على الأقل"
  ],
  "Sign in again to change your password": [
    "Reconnectez-vous pour modifier votre mot de passe",
    "سجّل الدخول مجدداً لتغيير كلمة المرور"
  ],
  "Current password could not be verified": [
    "Impossible de vérifier le mot de passe actuel",
    "تعذر التحقق من كلمة المرور الحالية"
  ],
  "Change profile photo": [
    "Modifier la photo de profil",
    "تغيير صورة الملف الشخصي"
  ],
  "Current password": [
    "Mot de passe actuel",
    "كلمة المرور الحالية"
  ],
  "Unable to load saved products": [
    "Impossible de charger les produits enregistrés",
    "تعذر تحميل المنتجات المحفوظة"
  ],
  "Store conversation": [
    "Conversation avec le magasin",
    "محادثة المتجر"
  ],
  "Loading messages…": [
    "Chargement des messages…",
    "جارٍ تحميل الرسائل…"
  ],
  "Unable to load account": [
    "Impossible de charger le compte",
    "تعذر تحميل الحساب"
  ],
  "Sign in to message stores": [
    "Connectez-vous pour contacter les magasins",
    "سجّل الدخول لمراسلة المتاجر"
  ],
  "Sign in to access your conversations and send messages.": [
    "Connectez-vous pour accéder à vos conversations et envoyer des messages.",
    "سجّل الدخول للوصول إلى محادثاتك وإرسال الرسائل."
  ],
  "Choose a conversation": [
    "Choisissez une conversation",
    "اختر محادثة"
  ],
  "Select a store to view your messages.": [
    "Sélectionnez un magasin pour voir vos messages.",
    "اختر متجراً لعرض رسائلك."
  ],
  "Conversation": [
    "Conversation",
    "محادثة"
  ],
  "Back to conversations": [
    "Retour aux conversations",
    "العودة إلى المحادثات"
  ],
  "Connection interrupted. Reconnecting…": [
    "Connexion interrompue. Reconnexion…",
    "انقطع الاتصال. جارٍ إعادة الاتصال…"
  ],
  "Message history": [
    "Historique des messages",
    "سجل الرسائل"
  ],
  "Unable to open conversation": [
    "Impossible d’ouvrir la conversation",
    "تعذر فتح المحادثة"
  ],
  "Check your connection or try opening this conversation again.": [
    "Vérifiez votre connexion ou essayez de rouvrir cette conversation.",
    "تحقق من اتصالك أو حاول فتح المحادثة من جديد."
  ],
  "Ask a question about a product or your order.": [
    "Posez une question sur un produit ou votre commande.",
    "اسأل عن منتج أو طلبك."
  ],
  "Load older messages": [
    "Charger les anciens messages",
    "تحميل الرسائل السابقة"
  ],
  "Could not load older messages. Try again.": [
    "Impossible de charger les anciens messages. Réessayez.",
    "تعذر تحميل الرسائل السابقة. حاول مجدداً."
  ],
  "Read": [
    "Lu",
    "مقروء"
  ],
  "Sent": [
    "Envoyé",
    "تم الإرسال"
  ],
  "Image": [
    "Image",
    "صورة"
  ],
  "New messages": [
    "Nouveaux messages",
    "رسائل جديدة"
  ],
  "You cannot send a message to this conversation. Your draft is kept here.": [
    "Vous ne pouvez pas envoyer de message dans cette conversation. Votre brouillon est conservé ici.",
    "لا يمكنك إرسال رسالة في هذه المحادثة. تم الاحتفاظ بمسودتك هنا."
  ],
  "Check your message (1–2,000 characters) and try again.": [
    "Vérifiez votre message (1 à 2 000 caractères) et réessayez.",
    "راجع رسالتك (من حرف إلى 2000 حرف) وحاول مجدداً."
  ],
  "Not sent. Your message is kept here; try again.": [
    "Message non envoyé. Votre brouillon est conservé ; réessayez.",
    "لم تُرسل الرسالة. تم حفظ مسودتك؛ حاول مجدداً."
  ],
  "Send message": [
    "Envoyer le message",
    "إرسال رسالة"
  ],
  "Refresh conversations": [
    "Actualiser les conversations",
    "تحديث المحادثات"
  ],
  "Search conversations": [
    "Rechercher des conversations",
    "البحث في المحادثات"
  ],
  "Search conversations…": [
    "Rechercher des conversations…",
    "البحث في المحادثات…"
  ],
  "Filter conversations": [
    "Filtrer les conversations",
    "تصفية المحادثات"
  ],
  "Unread": [
    "Non lus",
    "غير مقروءة"
  ],
  "Conversation list": [
    "Liste des conversations",
    "قائمة المحادثات"
  ],
  "Could not load messages.": [
    "Impossible de charger les messages.",
    "تعذر تحميل الرسائل."
  ],
  "No conversations yet": [
    "Aucune conversation pour le moment",
    "لا توجد محادثات بعد"
  ],
  "Message a store from its product page to get started.": [
    "Contactez un magasin depuis la page d’un produit pour commencer.",
    "راسل متجراً من صفحة المنتج للبدء."
  ],
  "Messages from your customers will appear here.": [
    "Les messages de vos clients apparaîtront ici.",
    "ستظهر رسائل عملائك هنا."
  ],
  "No matching conversations.": [
    "Aucune conversation correspondante.",
    "لا توجد محادثات مطابقة."
  ],
  "No messages yet": [
    "Aucun message pour le moment",
    "لا توجد رسائل بعد"
  ],
  "Unread: ": [
    "Non lus : ",
    "غير مقروءة: "
  ],
  "GPS is unavailable on this device. Use your address.": [
    "Le GPS est indisponible sur cet appareil. Utilisez votre adresse.",
    "نظام GPS غير متاح على هذا الجهاز. استخدم عنوانك."
  ],
  "Location accuracy is too low. Try again or use your address.": [
    "La précision de localisation est insuffisante. Réessayez ou utilisez votre adresse.",
    "دقة الموقع غير كافية. حاول مجدداً أو استخدم عنوانك."
  ],
  "Location unavailable. You can still use your written address.": [
    "Localisation indisponible. Vous pouvez toujours utiliser votre adresse écrite.",
    "الموقع غير متاح. لا يزال بإمكانك استخدام عنوانك المكتوب."
  ],
  "Delivery pin added": [
    "Point de livraison ajouté",
    "تمت إضافة نقطة التسليم"
  ],
  "Exact delivery pin (optional)": [
    "Point de livraison exact (facultatif)",
    "نقطة التسليم الدقيقة (اختياري)"
  ],
  "The assigned driver can navigate to this pin. Only this order uses it.": [
    "Le livreur assigné peut rejoindre ce point. Il est utilisé uniquement pour cette commande.",
    "يمكن لعامل التوصيل المكلف التوجه إلى هذه النقطة. تُستخدم لهذا الطلب فقط."
  ],
  "Use only if you are at the delivery address. Your pin helps the driver navigate.": [
    "Utilisez cette option uniquement à l’adresse de livraison. Le point guide le livreur.",
    "استخدم هذه الميزة فقط عند عنوان التسليم. تساعد النقطة عامل التوصيل على الوصول."
  ],
  "Locating…": [
    "Localisation en cours…",
    "جارٍ تحديد الموقع…"
  ],
  "Use my location": [
    "Utiliser ma position",
    "استخدام موقعي"
  ],
  "Remove delivery pin": [
    "Supprimer le point de livraison",
    "إزالة نقطة التسليم"
  ],
  "Detect my zone": [
    "Détecter ma zone",
    "تحديد منطقتي"
  ],
  "Pay with Flutterwave": [
    "Payer avec Flutterwave",
    "الدفع باستخدام Flutterwave"
  ],
  "Pay now": [
    "Payer maintenant",
    "ادفع الآن"
  ],
  "Choose at least one star": [
    "Choisissez au moins une étoile",
    "اختر نجمة واحدة على الأقل"
  ],
  "You already reviewed this trip": [
    "Vous avez déjà évalué cette livraison",
    "لقد قيّمت هذا التوصيل بالفعل"
  ],
  "Could not send your review": [
    "Impossible d’envoyer votre avis",
    "تعذر إرسال تقييمك"
  ],
  "Thanks for your review": [
    "Merci pour votre avis",
    "شكراً على تقييمك"
  ],
  "Rate": [
    "Évaluer",
    "قيّم"
  ],
  "your rider": [
    "votre livreur",
    "عامل التوصيل"
  ],
  "How did the trip go?": [
    "Comment s’est passée la livraison ?",
    "كيف كانت تجربة التوصيل؟"
  ],
  "Your comments (optional)": [
    "Vos commentaires (facultatif)",
    "ملاحظاتك (اختياري)"
  ],
  "Submit rating": [
    "Envoyer l’évaluation",
    "إرسال التقييم"
  ],
  "Destination": [
    "Destination",
    "الوجهة"
  ],
  "Last known rider position": [
    "Dernière position connue du livreur",
    "آخر موقع معروف لعامل التوصيل"
  ],
  "Waiting for rider location": [
    "En attente de la position du livreur",
    "في انتظار موقع عامل التوصيل"
  ],
  "Status unavailable. Retrying…": [
    "Statut indisponible. Nouvel essai…",
    "الحالة غير متاحة. جارٍ المحاولة مجدداً…"
  ],
  "Packed. Waiting for a rider.": [
    "Commande emballée. En attente d’un livreur.",
    "تم تجهيز الطلب. في انتظار عامل التوصيل."
  ],
  "Rider heading to the store": [
    "Le livreur se dirige vers le magasin",
    "عامل التوصيل في طريقه إلى المتجر"
  ],
  "On the way to you": [
    "En route vers vous",
    "في الطريق إليك"
  ],
  "Shop local. Live well.": [
    "Achetez local, vivez mieux.",
    "تسوق محلياً. عِش أفضل."
  ],
  "Discover everyday essentials and unique finds from Zanzibar shops. Browse, compare and track orders with ease.": [
    "Découvrez les essentiels du quotidien et les trouvailles des magasins de Zanzibar. Parcourez, comparez et suivez vos commandes facilement.",
    "اكتشف احتياجاتك اليومية والمنتجات المميزة من متاجر زنجبار. تصفح وقارن وتتبع طلباتك بسهولة."
  ],
  "View your bag": [
    "Voir votre panier",
    "عرض سلتك"
  ],
  "Sell": [
    "Vendre",
    "البيع"
  ],
  "Open a store": [
    "Ouvrir un magasin",
    "فتح متجر"
  ],
  "Seller help": [
    "Aide aux vendeurs",
    "مساعدة البائعين"
  ],
  "A marketplace for local products in Zanzibar.": [
    "Un marché pour les produits locaux à Zanzibar.",
    "سوق للمنتجات المحلية في زنجبار."
  ],
  "Privacy": [
    "Confidentialité",
    "الخصوصية"
  ],
  "Terms": [
    "Conditions",
    "الشروط"
  ],
  "Search products or @store": [
    "Rechercher des produits ou @magasin",
    "ابحث عن منتجات أو @متجر"
  ],
  "Toggle theme": [
    "Changer le thème",
    "تبديل المظهر"
  ],
  "Voice search not supported in this browser": [
    "La recherche vocale n’est pas prise en charge dans ce navigateur",
    "البحث الصوتي غير مدعوم في هذا المتصفح"
  ],
  "Microphone permission denied. Click to retry": [
    "Accès au microphone refusé. Cliquez pour réessayer",
    "تم رفض إذن الميكروفون. انقر للمحاولة مجدداً"
  ],
  "Microphone permission denied. Click the microphone icon in your browser address bar to allow access, then click again.": [
    "Accès au microphone refusé. Cliquez sur l’icône du microphone dans la barre d’adresse pour autoriser l’accès, puis réessayez.",
    "تم رفض إذن الميكروفون. انقر على رمز الميكروفون في شريط عنوان المتصفح للسماح بالوصول، ثم حاول مرة أخرى."
  ],
  "Stop listening": [
    "Arrêter l’écoute",
    "إيقاف الاستماع"
  ],
  "Voice search": [
    "Recherche vocale",
    "البحث الصوتي"
  ],
  "Requesting microphone permission...": [
    "Demande d’accès au microphone…",
    "جارٍ طلب إذن الميكروفون…"
  ],
  "Voice": [
    "Voix",
    "الصوت"
  ],
  "Link copied": [
    "Lien copié",
    "تم نسخ الرابط"
  ],
  "Copy link": [
    "Copier le lien",
    "نسخ الرابط"
  ],
  "Failed to update wishlist. Try again.": [
    "Impossible de mettre à jour la liste de favoris. Réessayez.",
    "تعذر تحديث قائمة المنتجات المحفوظة. حاول مجدداً."
  ]
}

Object.assign(additional, {
  'Unable to start payment': ['Impossible de lancer le paiement','تعذر بدء الدفع'],
  'Results for “{q}”': ['Résultats pour « {q} »','نتائج البحث عن «{q}»'],
  'Estimated: {n} days': ['Estimation : {n} jours','المدة المقدرة: {n} أيام'],
  '{name} added to your bag': ['{name} ajouté à votre panier','تمت إضافة {name} إلى سلتك'],
  '{n} unread': ['{n} non lus','{n} غير مقروءة'],
  '{n} conversations': ['{n} conversations','{n} محادثات'],
  ' · {n}s ago': [' · il y a {n} s',' · منذ {n} ثوانٍ'],
  'View bag: {n} items': ['Voir le panier : {n} articles','عرض السلة: {n} عناصر'],
  'Share via WhatsApp':['Partager via WhatsApp','المشاركة عبر واتساب'],
  'Track via WhatsApp':['Suivre via WhatsApp','التتبع عبر واتساب'],
})

Object.assign(additional, {
  "Marketplace map": [
    "Carte du marché",
    "خريطة السوق"
  ],
  "Find approved stores across Zanzibar": [
    "Trouvez les magasins approuvés à Zanzibar",
    "ابحث عن المتاجر المعتمدة في زنجبار"
  ],
  "{n} stores": [
    "{n} magasins",
    "{n} متاجر"
  ],
  "1 store": [
    "1 magasin",
    "متجر واحد"
  ],
  "Satellite": [
    "Satellite",
    "القمر الصناعي"
  ],
  "Show all of Zanzibar": [
    "Afficher tout Zanzibar",
    "عرض زنجبار بالكامل"
  ],
  "Show my location": [
    "Afficher ma position",
    "عرض موقعي"
  ],
  "Exit fullscreen": [
    "Quitter le plein écran",
    "الخروج من ملء الشاشة"
  ],
  "Fullscreen": [
    "Plein écran",
    "ملء الشاشة"
  ],
  "Loading Zanzibar map…": [
    "Chargement de la carte de Zanzibar…",
    "جارٍ تحميل خريطة زنجبار…"
  ],
  "Map failed to load.": [
    "Impossible de charger la carte.",
    "تعذر تحميل الخريطة."
  ],
  "Your location is outside the Zanzibar map.": [
    "Votre position est en dehors de la carte de Zanzibar.",
    "موقعك خارج خريطة زنجبار."
  ],
  "You are shown on the map": [
    "Votre position est affichée sur la carte",
    "يظهر موقعك على الخريطة"
  ],
  "We could not find your location": [
    "Impossible de trouver votre position",
    "تعذر تحديد موقعك"
  ],
  "Visit store": [
    "Visiter le magasin",
    "زيارة المتجر"
  ],
  "Zoom in": [
    "Agrandir",
    "تكبير"
  ],
  "Zoom out": [
    "Réduire",
    "تصغير"
  ],
  "Page not found": [
    "Page introuvable",
    "الصفحة غير موجودة"
  ],
  "Something went wrong": [
    "Une erreur est survenue",
    "حدث خطأ"
  ],
  "Unable to load the shop. Please try again.": [
    "Impossible de charger le magasin. Réessayez.",
    "تعذر تحميل المتجر. حاول مجدداً."
  ],
  "Error ID:": [
    "Identifiant de l’erreur :",
    "معرّف الخطأ:"
  ],
  "Previous page": [
    "Page précédente",
    "الصفحة السابقة"
  ],
  "Next page": [
    "Page suivante",
    "الصفحة التالية"
  ],
  "Close": [
    "Fermer",
    "إغلاق"
  ],
  "Dismiss": [
    "Ignorer",
    "تجاهل"
  ],
  "Loading more…": [
    "Chargement de la suite…",
    "جارٍ تحميل المزيد…"
  ],
  "Email:": [
    "E-mail :",
    "البريد الإلكتروني:"
  ],
  "Phone/WhatsApp:": [
    "Téléphone/WhatsApp :",
    "الهاتف/واتساب:"
  ],
  "Hours:": [
    "Horaires :",
    "ساعات العمل:"
  ],
  "Mon–Sat 8am–6pm EAT": [
    "Lun.–sam. 8 h–18 h EAT",
    "الاثنين–السبت 8 صباحاً–6 مساءً EAT"
  ],
  "Numbers that tell our story": [
    "Des chiffres qui racontent notre histoire",
    "أرقام تحكي قصتنا"
  ],
  "Zanshop story": [
    "L’histoire de Zanshop",
    "قصة زانشوب"
  ],
  "Since 2023": [
    "Depuis 2023",
    "منذ 2023"
  ],
  "The principles that guide everything we build": [
    "Les principes qui guident tout ce que nous construisons",
    "المبادئ التي توجه كل ما نبنيه"
  ],
  "Thank you for your review!": [
    "Merci pour votre avis !",
    "شكراً على تقييمك!"
  ]
})

const byEnglish = new Map<string, TranslationKey>()
for (const [key,value] of Object.entries(translations.en)) {
  if (!byEnglish.has(value)) byEnglish.set(value, key as TranslationKey)
}

export function hasMarketplaceTranslation(en: string) {
  return Object.prototype.hasOwnProperty.call(additional,en) || byEnglish.has(en)
}

export function marketplaceCopy(lang: Language, en: string, sw: string, values?: Record<string,string|number>) {
  let result: string
  if (lang === 'sw') result = sw
  else if (lang === 'en') result = en
  else {
    const phrase = additional[en]
    const key = byEnglish.get(en)
    result = phrase ? phrase[lang === 'fr' ? 0 : 1] : key ? translations[lang][key] : en
  }
  return values ? result.replace(/\{(\w+)\}/g, (match, key) => Object.prototype.hasOwnProperty.call(values,key) ? String(values[key]) : match) : result
}
