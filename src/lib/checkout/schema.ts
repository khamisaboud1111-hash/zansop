import {z} from 'zod'
export const deliveryZoneSchema=z.enum(['stone_town','north_zanzibar','south_zanzibar','east_zanzibar','west_zanzibar','pemba_island'])
export const deliveryDetailsSchema=z.object({delivery_name:z.string().trim().min(2).max(100),delivery_phone:z.string().trim().regex(/^(?:\+?255|0)[67]\d{8}$/),delivery_zone:deliveryZoneSchema,delivery_address:z.string().trim().min(5).max(500),notes:z.string().trim().max(500).optional().default('')})
export const checkoutItemsSchema=z.array(z.object({product_id:z.string().uuid(),quantity:z.number().int().min(1).max(1000)})).min(1).max(100).superRefine((items,ctx)=>{const seen=new Set<string>();items.forEach((item,index)=>{if(seen.has(item.product_id))ctx.addIssue({code:z.ZodIssueCode.custom,path:[index,'product_id'],message:'Duplicate product'});seen.add(item.product_id)})})
export const quoteRequestSchema=z.object({items:checkoutItemsSchema,delivery_zone:deliveryZoneSchema})
export const checkoutOrderSchema=deliveryDetailsSchema.extend({items:checkoutItemsSchema,payment_method:z.enum(['cod','mpesa','tigopesa','airtelmoney','halopesa']),checkout_id:z.string().uuid(),expected_total:z.number().int().positive().max(2147483647)})
export type DeliveryDetails=z.infer<typeof deliveryDetailsSchema>
export type CheckoutQuote={subtotal:number;delivery_fee:number;total:number;estimated_days:number;items:{product_id:string;name:string;price:number;quantity:number;stock_quantity:number}[]}
