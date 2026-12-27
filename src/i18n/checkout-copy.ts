import { marketplaceCopy } from './marketplace-copy'
import type { Language } from './translations'

const errors: Record<string,[sw:string,fr:string,ar:string]> = {
  'Could not load delivery details. Please try again.':['Imeshindikana kupakia taarifa za usafirishaji. Jaribu tena.','Impossible de charger les informations de livraison. Réessayez.','تعذر تحميل بيانات التوصيل. حاول مجدداً.'],
  'Invalid delivery details':['Taarifa za usafirishaji si sahihi.','Informations de livraison invalides.','بيانات التوصيل غير صالحة.'],
  'Please sign in':['Tafadhali ingia.','Veuillez vous connecter.','يرجى تسجيل الدخول.'],
  'Unable to save delivery details':['Imeshindikana kuhifadhi taarifa za usafirishaji.','Impossible d’enregistrer les informations de livraison.','تعذر حفظ بيانات التوصيل.'],
  'Delivery is not available in that zone.':['Usafirishaji haupatikani katika eneo hilo.','La livraison n’est pas disponible dans cette zone.','التوصيل غير متاح في هذه المنطقة.'],
  'Invalid cart or delivery zone':['Kikapu au eneo la usafirishaji si sahihi.','Panier ou zone de livraison invalide.','السلة أو منطقة التوصيل غير صالحة.'],
  'Order total is invalid':['Jumla ya agizo si sahihi.','Le total de la commande est invalide.','إجمالي الطلب غير صالح.'],
  'This item cannot be delivered to this area. Change your address or update your bag.':['Bidhaa hii haiwezi kufikishwa katika eneo hilo. Badili anwani au sasisha kikapu.','Ce produit ne peut pas être livré dans cette zone. Modifiez votre adresse ou votre panier.','لا يمكن توصيل هذا المنتج إلى هذه المنطقة. غيّر العنوان أو حدّث السلة.'],
  'Unable to calculate your order. Please retry.':['Imeshindikana kukokotoa jumla ya agizo. Jaribu tena.','Impossible de calculer le montant de la commande. Réessayez.','تعذر حساب إجمالي طلبك. حاول مجدداً.'],
  'Invalid order details':['Taarifa za agizo si sahihi.','Informations de commande invalides.','بيانات الطلب غير صالحة.'],
  'Could not verify delivery availability.':['Imeshindikana kuthibitisha upatikanaji wa usafirishaji.','Impossible de vérifier la disponibilité de la livraison.','تعذر التحقق من توفر التوصيل.'],
  'Delivery pin changed or is invalid. Please review your order.':['Eneo la GPS limebadilika au si sahihi. Kagua agizo.','Le point de livraison a changé ou est invalide. Vérifiez votre commande.','تغيرت نقطة التسليم أو أصبحت غير صالحة. راجع طلبك.'],
  'Delivery unavailable. Please refresh your bag.':['Usafirishaji haupatikani. Sasisha kikapu chako.','Livraison indisponible. Actualisez votre panier.','التوصيل غير متاح. حدّث سلتك.'],
  'Online payments are unavailable. Choose cash on delivery.':['Malipo ya mtandaoni hayapatikani. Chagua kulipa ukipokea.','Le paiement en ligne est indisponible. Choisissez le paiement à la livraison.','الدفع الإلكتروني غير متاح. اختر الدفع عند الاستلام.'],
  'Could not open payment provider. Your order is saved; try Pay now from the order.':['Imeshindikana kufungua huduma ya malipo. Agizo limehifadhiwa; chagua Lipa sasa kwenye agizo.','Impossible d’ouvrir le prestataire de paiement. Commande enregistrée ; choisissez Payer maintenant depuis la commande.','تعذر فتح مزود الدفع. تم حفظ طلبك؛ اختر ادفع الآن من صفحة الطلب.'],
  'Invalid order':['Agizo si sahihi.','Commande invalide.','الطلب غير صالح.'],
  'Invalid payment gateway response':['Jibu la mtoa huduma ya malipo si sahihi.','Réponse du prestataire de paiement invalide.','استجابة مزود الدفع غير صالحة.'],
  'Online payments are not available. Contact support or pay on delivery on your next order.':['Malipo ya mtandaoni hayapatikani. Wasiliana nasi au chagua kulipa ukipokea kwa agizo lijalo.','Le paiement en ligne est indisponible. Contactez l’assistance ou payez à la livraison lors de la prochaine commande.','الدفع الإلكتروني غير متاح. اتصل بالدعم أو ادفع عند الاستلام في طلبك القادم.'],
  'Order not found':['Agizo halipatikani.','Commande introuvable.','الطلب غير موجود.'],
  'Payment is already being prepared or is unavailable. Check your order before retrying.':['Malipo tayari yanaandaliwa au hayapatikani. Kagua agizo kabla ya kujaribu tena.','Le paiement est en cours de préparation ou indisponible. Vérifiez votre commande avant de réessayer.','الدفع قيد التحضير أو غير متاح. تحقق من طلبك قبل المحاولة مجدداً.'],
  'This order cannot be paid online':['Agizo hili haliwezi kulipiwa mtandaoni.','Cette commande ne peut pas être payée en ligne.','لا يمكن دفع هذا الطلب إلكترونياً.'],
  'Unable to record payment. Contact support before retrying.':['Imeshindikana kurekodi malipo. Wasiliana nasi kabla ya kujaribu tena.','Impossible d’enregistrer le paiement. Contactez l’assistance avant de réessayer.','تعذر تسجيل الدفع. اتصل بالدعم قبل المحاولة مجدداً.'],
  'Unable to place order. Please review your cart and retry.':['Imeshindikana kuweka agizo. Kagua kikapu kisha ujaribu tena.','Impossible de passer la commande. Vérifiez votre panier et réessayez.','تعذر تقديم الطلب. راجع سلتك وحاول مجدداً.'],
  'Unable to complete your order':['Imeshindikana kukamilisha agizo. Jaribu tena.','Impossible de terminer la commande. Réessayez.','تعذر إكمال طلبك. حاول مجدداً.'],
}
export function checkoutError(lang:Language,message:string) {
  const aliases:Record<string,string> = {
    'Unable to load delivery details':'Could not load delivery details. Please try again.',
    'Unable to load details':'Could not load delivery details. Please try again.',
    'Could not save details':'Unable to save delivery details',
    'Unable to calculate total':'Unable to calculate your order. Please retry.',
    'Unable to calculate your order':'Unable to calculate your order. Please retry.',
    'Unauthorized':'Please sign in',
    'Order could not be created':'Unable to place order. Please review your cart and retry.',
    'Payment could not be started':'Could not open payment provider. Your order is saved; try Pay now from the order.',
    'Payment unavailable':'Payment is already being prepared or is unavailable. Check your order before retrying.',
  }
  if(message==='QUOTE_CHANGED'||message==='Order total changed. Review the updated quote before confirming.')
    return marketplaceCopy(lang,'The total changed. Review the updated price and confirm again.','Bei imebadilika. Angalia jumla mpya kabla ya kuagiza.')
  if(message==='Checkout one store at a time.')return marketplaceCopy(lang,'Checkout one store at a time','Agiza kutoka duka moja kwa wakati')
  const unavailable = message.match(/^(.+) is unavailable in the selected quantity\. Please update your cart\.$/)
  if(unavailable) {
    const name=unavailable[1]
    const labels={sw:`Idadi ya ${name} uliyochagua haipatikani. Sasisha kikapu.`,en:message,fr:`${name} n’est pas disponible en quantité choisie. Actualisez votre panier.`,ar:`الكمية المختارة من ${name} غير متوفرة. حدّث سلتك.`}
    return labels[lang]
  }
  const key=aliases[message]??message
  const translated=errors[key]
  if(translated) return lang==='en'?key:translated[lang==='sw'?0:lang==='fr'?1:2]
  return lang==='en' ? message : errors['Unable to complete your order'][lang==='sw'?0:lang==='fr'?1:2]
}
