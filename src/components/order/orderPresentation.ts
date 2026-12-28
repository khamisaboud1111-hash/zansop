import type { Language } from '@/i18n/translations'
import type { OrderStatus } from '@/types'

export function orderCopy(lang: Language, en: string, sw: string, fr: string, ar: string) {
  return lang==='sw'?sw:lang==='fr'?fr:lang==='ar'?ar:en
}
export const terminalOrder = (status:string) => ['delivered','cancelled','refunded'].includes(status)
export function orderStage(lang:Language,status:string,deliveryStatus?:string,waitingForPayment=false) {
  const c=(en:string,sw:string,fr:string,ar:string)=>orderCopy(lang,en,sw,fr,ar)
  if (status==='delivered') return {title:c('Your order has arrived','Agizo lako limefika','Votre commande est arrivée','وصل طلبك'), subtitle:c('Thank you for shopping with Zanshop.','Asante kwa kununua Zanshop.','Merci de vos achats sur Zanshop.','شكراً لتسوقك مع زانشوب.')}
  if (status==='cancelled') return {title:c('Order cancelled','Agizo limeghairiwa','Commande annulée','أُلغي الطلب'),subtitle:''}
  if (status==='refunded') return {title:c('Order refunded','Agizo limerejeshewa fedha','Commande remboursée','تم استرداد مبلغ الطلب'),subtitle:''}
  if (status==='pending'&&waitingForPayment) return {title:c('Waiting for payment','Tunasubiri malipo','En attente du paiement','في انتظار الدفع'),subtitle:c('Complete your payment to continue.','Kamilisha malipo ili kuendelea.','Terminez le paiement pour continuer.','أكمل الدفع للمتابعة.')}
  if (deliveryStatus==='picked_up'||status==='out_for_delivery') return {title:c('Your order is on the way','Agizo lako liko njiani','Votre commande est en route','طلبك في الطريق'),subtitle:c('Follow the delivery updates here.','Fuatilia taarifa za usafirishaji hapa.','Suivez les mises à jour ici.','تابع تحديثات التوصيل هنا.')}
  if (deliveryStatus==='accepted') return {title:c('Rider heading to the store','Dereva anaelekea dukani','Le livreur se rend au magasin','المندوب في طريقه إلى المتجر'),subtitle:c('Your rider will collect the order.','Dereva atachukua agizo lako.','Votre livreur va récupérer la commande.','سيستلم المندوب طلبك.')}
  if (status==='packed') return {title:c('Ready for pickup','Agizo liko tayari','Prête pour le retrait','طلبك جاهز للاستلام'),subtitle:c('Waiting for a rider to accept the delivery.','Tunasubiri dereva akubali usafirishaji.','En attente de l’acceptation par un livreur.','في انتظار قبول المندوب للتوصيل.')}
  if (status==='confirmed') return {title:c('Order confirmed','Agizo limethibitishwa','Commande confirmée','تم تأكيد الطلب'),subtitle:c('The store is preparing your order.','Duka linaandaa agizo lako.','Le magasin prépare votre commande.','المتجر يُحضّر طلبك.')}
  return {title:c('Order placed','Agizo limewekwa','Commande passée','تم تقديم الطلب'),subtitle:c('Waiting for the store to confirm.','Tunasubiri duka lithibitishe.','En attente de la confirmation du magasin.','في انتظار تأكيد المتجر.')}
}
export const orderSteps:OrderStatus[]=['pending','confirmed','packed','out_for_delivery','delivered']
