package com.zivwa.agristore.api;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.beans.factory.ObjectProvider;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
@ConditionalOnExpression("'${app.auth-mode:local}' == 'local' or '${app.auth-mode:local}' == 'firebase-commerce'")
public class LocalCommerceController {
 private final LocalStore s; private final boolean testPayments; private final ObjectProvider<FirebaseAuth> firebaseAuth;
 // Firebase catalogues use active products without managed stock, including older zero-valued packs.
 @Value("${app.track-stock:#{'${app.auth-mode:local}' != 'firebase-commerce'}}")
 private boolean trackStock;
 private final RazorpayTestGateway gateway;
 public LocalCommerceController(RazorpayTestGateway gateway,LocalStore s,@Value("${app.test-payments:false}") boolean testPayments,ObjectProvider<FirebaseAuth> firebaseAuth){this.gateway=gateway;this.s=s;this.testPayments=testPayments;this.firebaseAuth=firebaseAuth;}
 private String uid(Authentication a){return a.getName();}
 private String id(){return UUID.randomUUID().toString();}
 private int number(Object v){try{return Integer.parseInt(String.valueOf(v));}catch(Exception e){throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Integer required");}}
 private Map<String,Object> notFound(Object value){if(value==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Record not found");return s.obj(value);}
 @PostMapping("/auth/register") public Map<String,Object> register(@RequestBody Map<String,Object> input){return s.register(input);}
 @PostMapping("/auth/login") public Map<String,Object> login(@RequestBody Map<String,Object> input){return s.login(input);}
 @PostMapping("/auth/logout") public Map<String,Object> logout(@RequestHeader("Authorization") String token){s.logout(token.substring(7));return Map.of("ok",true);}
 @GetMapping("/auth/me") public Map<String,Object> me(Authentication a){return s.profile(uid(a));}
 @GetMapping("/profile") public Map<String,Object> profile(Authentication a){return s.profile(uid(a));}
 @PutMapping("/profile") public Map<String,Object> profile(@RequestBody Map<String,Object> input,Authentication a){synchronized(s){var user=s.obj(s.map("users").get(uid(a)));for(String key:List.of("name","phone"))if(input.containsKey(key)){String value=s.text(input,key);s.require(value.length()<=120,"Profile value too long");user.put(key,value);}s.save();return s.profile(uid(a));}}
 @GetMapping("/store") public Map<String,Object> store(){return Map.of("settings",s.map("settings"),"testPayments",testPayments,"razorpayTest",gateway.enabled());}
 private Map<String,Object> quantities(String uid){return s.obj(s.map("carts").computeIfAbsent(uid,k->new LinkedHashMap<String,Object>()));}
 private Map<String,Object> cartFor(String uid){List<Map<String,Object>> rows=new ArrayList<>();long total=0;for(var e:quantities(uid).entrySet()){Models.Product p;try{p=s.catalog.cartProduct(e.getKey(),true);}catch(ResponseStatusException ex){continue;}int q=number(e.getValue());long line=p.pricePaise()*q;total+=line;rows.add(Map.of("product",p,"quantity",q,"lineTotalPaise",line));}return Map.of("items",rows,"totalPaise",total);}
 @GetMapping("/cart") public Map<String,Object> cart(Authentication a){synchronized(s){return cartFor(uid(a));}}
 @PutMapping("/cart/items") public Map<String,Object> cart(@RequestBody Map<String,Object> input,Authentication a){synchronized(s){String pid=s.text(input,"productId");int q=number(input.get("quantity"));s.require(q>=0&&q<=99,"Quantity must be 0 to 99");var rows=quantities(uid(a));String key=q==0?pid:(pid.contains("::")?pid:s.catalog.cartKey(pid,s.text(input,"variantSku")));if(q==0)rows.remove(key);else{var product=s.catalog.cartProduct(key,false);if(trackStock&&product.availableStock()!=null&&q>product.availableStock())throw new ResponseStatusException(HttpStatus.CONFLICT,"Insufficient stock");s.require(rows.size()<50||rows.containsKey(key),"Cart limit reached");rows.put(key,q);}s.save();return cartFor(uid(a));}}
 private Map<String,Object> addressRows(String uid){return s.obj(s.map("addresses").computeIfAbsent(uid,k->new LinkedHashMap<String,Object>()));}
 @PostMapping("/cart/items")
 public Map<String,Object> addCartItem(@RequestBody Map<String,Object> input, Authentication auth) {
  synchronized (s) {
   String productId = s.text(input, "productId");
   String key = s.catalog.cartKey(productId, s.text(input, "variantSku"));
   int amount = number(input.get("quantity"));
   s.require(amount > 0 && amount <= 99, "Quantity must be 1 to 99");
   int previous = number(quantities(uid(auth)).getOrDefault(key, 0));
   return cart(Map.of("productId", key, "quantity", previous + amount), auth);
  }
 }
  @GetMapping("/addresses") public Collection<Object> addresses(Authentication a){synchronized(s){return new ArrayList<>(addressRows(uid(a)).values());}}
 private Map<String,Object> saveAddress(String id,Map<String,Object> input,String uid){var rows=addressRows(uid);if(id!=null)notFound(rows.get(id));else id=id();var out=new LinkedHashMap<String,Object>();for(String key:List.of("name","line1","city","state","postalCode","phone")){String value=s.text(input,key);s.require(!value.isBlank()&&value.length()<=250,"Valid "+key+" required");out.put(key,value);}s.require(s.text(out,"postalCode").matches("[1-9][0-9]{5}"),"Invalid postal code");s.require(s.text(out,"phone").matches("[6-9][0-9]{9}"),"Invalid phone");out.put("id",id);rows.put(id,out);s.save();return out;}
 @PostMapping("/addresses") public Map<String,Object> address(@RequestBody Map<String,Object> input,Authentication a){synchronized(s){return saveAddress(null,input,uid(a));}}
 @PutMapping("/addresses/{id}") public Map<String,Object> address(@PathVariable String id,@RequestBody Map<String,Object> input,Authentication a){synchronized(s){return saveAddress(id,input,uid(a));}}
 @DeleteMapping("/addresses/{id}") public ResponseEntity<Void> deleteAddress(@PathVariable String id,Authentication a){synchronized(s){notFound(addressRows(uid(a)).remove(id));s.save();return ResponseEntity.noContent().build();}}
 @GetMapping("/orders") public List<Map<String,Object>> orders(Authentication a){synchronized(s){return s.map("orders").values().stream().map(s::obj).filter(o->uid(a).equals(o.get("customerId"))).map(this::orderWithImages).toList();}}
 private Map<String,Object> order(String id,Authentication a){var o=notFound(s.map("orders").get(id));if(!uid(a).equals(o.get("customerId")))throw new ResponseStatusException(HttpStatus.NOT_FOUND);return o;}
 @GetMapping("/orders/{id}") public Map<String,Object> orderDetail(@PathVariable String id,Authentication a){synchronized(s){return orderWithImages(order(id,a));}}
 private Map<String,Object> orderWithImages(Map<String,Object> order){var copy=new LinkedHashMap<String,Object>(order);List<Map<String,Object>> items=new ArrayList<>();for(Object value:(List<?>)order.get("items")){var row=new LinkedHashMap<String,Object>(s.obj(value));if(s.text(row,"imageUrl").isBlank())try{var product=s.catalog.cartProduct(s.text(row,"productId"),true);if(!product.imageUrls().isEmpty())row.put("imageUrl",product.imageUrls().get(0));}catch(ResponseStatusException ignored){}items.add(row);}copy.put("items",items);return copy;}
 private Map<String,Object> couponQuote(String raw,long subtotal){String code=raw==null?"":raw.trim().toUpperCase(Locale.ROOT);long discount=0;if(!code.isBlank()){Object saved=s.map("coupons").get(code);s.require(saved!=null,"Invalid coupon code");var coupon=s.obj(saved);s.require(Boolean.TRUE.equals(coupon.get("active")),"Coupon is inactive");String expiry=s.text(coupon,"expiresAt");if(!expiry.isBlank())s.require(!LocalDate.parse(expiry).isBefore(LocalDate.now(ZoneId.of("Asia/Kolkata"))),"Coupon has expired");long minimum=((Number)coupon.getOrDefault("minOrderPaise",0)).longValue();s.require(subtotal>=minimum,"Cart total does not meet the coupon minimum");long value=((Number)coupon.get("value")).longValue();discount="PERCENT".equals(coupon.get("discountType"))?subtotal*value/100:value;long maximum=((Number)coupon.getOrDefault("maxDiscountPaise",0)).longValue();if(maximum>0)discount=Math.min(discount,maximum);discount=Math.min(discount,subtotal);}return Map.of("couponCode",code,"subtotalPaise",subtotal,"discountPaise",discount,"totalPaise",subtotal-discount);}
 @PostMapping("/checkout/quote") public Map<String,Object> quote(@RequestBody Map<String,Object> input,Authentication a){synchronized(s){long subtotal=((Number)cartFor(uid(a)).get("totalPaise")).longValue();s.require(subtotal>0,"Cart is empty");return couponQuote(s.text(input,"couponCode"),subtotal);}}
 @PostMapping("/orders") public Map<String,Object> checkout(@RequestBody Map<String,Object> input,@RequestHeader("Idempotency-Key") String key,Authentication a){synchronized(s){s.require(!key.isBlank()&&key.length()<=100,"Invalid checkout key");String dedupe=uid(a)+":"+key;if(s.map("checkoutKeys").containsKey(dedupe))return order(String.valueOf(s.map("checkoutKeys").get(dedupe)),a);var address=notFound(addressRows(uid(a)).get(s.text(input,"addressId")));String method=s.text(input,"paymentMethod");s.require(method.equals("COD")||(method.equals("RAZORPAY_TEST")&&gateway.enabled())||(testPayments&&method.equals("TEST")),"Unsupported payment method");var quantities=quantities(uid(a));s.require(!quantities.isEmpty(),"Cart is empty");List<Map<String,Object>> items=new ArrayList<>();long subtotal=0;for(var e:quantities.entrySet()){var p=s.catalog.cartProduct(e.getKey(),false);int q=number(e.getValue());if(trackStock&&p.availableStock()!=null&&q>p.availableStock())throw new ResponseStatusException(HttpStatus.CONFLICT,"Insufficient stock for "+p.name());subtotal+=q*p.pricePaise();var line=new LinkedHashMap<String,Object>();line.put("productId",p.id());line.put("name",p.name());line.put("sku",p.sku());line.put("quantity",q);line.put("unitPricePaise",p.pricePaise());line.put("imageUrl",p.imageUrls().isEmpty()?"":p.imageUrls().get(0));items.add(line);}var quote=couponQuote(s.text(input,"couponCode"),subtotal);if(method.equals("RAZORPAY_TEST"))s.require(((Number)quote.get("totalPaise")).longValue()>=100,"Minimum online payment is INR 1");for(var e:quantities.entrySet()){var p=s.catalog.cartProduct(e.getKey(),false);if(trackStock&&p.availableStock()!=null)s.catalog.updateCartStock(e.getKey(),p.availableStock()-number(e.getValue()));}var o=new LinkedHashMap<String,Object>();String oid=id();o.put("id",oid);o.put("customerId",uid(a));o.put("items",items);o.put("address",new LinkedHashMap<>(address));o.put("subtotalPaise",subtotal);o.put("couponCode",quote.get("couponCode"));o.put("discountPaise",quote.get("discountPaise"));o.put("totalPaise",quote.get("totalPaise"));o.put("status",method.equals("COD")?"PLACED":"PAYMENT_PENDING");o.put("paymentStatus",method.equals("COD")?"COD_PENDING":"PENDING");o.put("paymentMethod",method);o.put("createdAt",Instant.now().toString());s.map("orders").put(oid,o);s.map("checkoutKeys").put(dedupe,oid);quantities.clear();s.save();return o;}}
 @GetMapping("/admin/coupons") public Collection<Object> coupons(){synchronized(s){return new ArrayList<>(s.map("coupons").values());}}
 @PutMapping("/admin/coupons/{code}") public Map<String,Object> saveCoupon(@PathVariable String code,@RequestBody Map<String,Object> input){synchronized(s){code=code.trim().toUpperCase(Locale.ROOT);s.require(code.matches("[A-Z0-9-]{3,24}"),"Coupon code must be 3–24 letters, numbers or hyphens");String type=s.text(input,"discountType");s.require(type.equals("PERCENT")||type.equals("FIXED"),"Choose a discount type");long value=((Number)input.getOrDefault("value",0)).longValue();long minimum=((Number)input.getOrDefault("minOrderPaise",0)).longValue();long maximum=((Number)input.getOrDefault("maxDiscountPaise",0)).longValue();s.require(value>0&&(type.equals("FIXED")||value<=100)&&minimum>=0&&maximum>=0,"Invalid coupon amounts");String expiry=s.text(input,"expiresAt");if(!expiry.isBlank())try{LocalDate.parse(expiry);}catch(Exception e){throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Use a valid expiry date");}var coupon=new LinkedHashMap<String,Object>();coupon.put("code",code);coupon.put("discountType",type);coupon.put("value",value);coupon.put("minOrderPaise",minimum);coupon.put("maxDiscountPaise",maximum);coupon.put("expiresAt",expiry);coupon.put("active",Boolean.TRUE.equals(input.get("active")));s.map("coupons").put(code,coupon);s.save();return coupon;}}
 @DeleteMapping("/admin/coupons/{code}") public ResponseEntity<Void> deleteCoupon(@PathVariable String code){synchronized(s){notFound(s.map("coupons").remove(code.trim().toUpperCase(Locale.ROOT)));s.save();return ResponseEntity.noContent().build();}}
 @PostMapping("/orders/{id}/razorpay")
 public Map<String,Object> razorpay(@PathVariable String id, Authentication a){
  long amount;
  synchronized(s){
   var o=order(id,a);
   s.require("RAZORPAY_TEST".equals(o.get("paymentMethod")) && "PAYMENT_PENDING".equals(o.get("status")),"Not a pending Razorpay order");
   if(o.containsKey("razorpayOrderId"))return checkoutOptions(o);
   amount=((Number)o.get("totalPaise")).longValue();
  }
  String remote=gateway.create(id,amount);
  synchronized(s){
   var o=order(id,a);
   s.require("PAYMENT_PENDING".equals(o.get("status")),"Order is no longer pending");
   if(!o.containsKey("razorpayOrderId")){
    o.put("razorpayOrderId",remote);
    s.save();
   }
   return checkoutOptions(o);
  }
 }
 private Map<String,Object> checkoutOptions(Map<String,Object> o){
  return Map.of("key",gateway.publicKey(),"order_id",o.get("razorpayOrderId"),"amount",o.get("totalPaise"),"currency","INR");
 }
 @PostMapping("/orders/{id}/razorpay/verify")
 public Map<String,Object> verifyRazorpay(@PathVariable String id,@RequestBody Map<String,String> callback,Authentication a){
  String remote;
  long amount;
  synchronized(s){
   var o=order(id,a);
   s.require("RAZORPAY_TEST".equals(o.get("paymentMethod")) && o.containsKey("razorpayOrderId"),"No Razorpay order");
   if("PAID".equals(o.get("paymentStatus")))return o;
   s.require("PAYMENT_PENDING".equals(o.get("status")),"Order is no longer pending");
   remote=(String)o.get("razorpayOrderId");
   amount=((Number)o.get("totalPaise")).longValue();
  }
  String payment=gateway.check(remote,amount,callback);
  synchronized(s){
   var o=order(id,a);
   if("PAID".equals(o.get("paymentStatus")))return o;
   s.require("PAYMENT_PENDING".equals(o.get("status")) && remote.equals(o.get("razorpayOrderId")) &&
     amount==((Number)o.get("totalPaise")).longValue(),"Order changed");
   if(payment!=null){
    o.put("razorpayPaymentId",payment);
    o.put("paymentStatus","PAID");
    o.put("status","PLACED");
    s.save();
   }
   return o;
  }
 }
 @PostMapping("/orders/{id}/test-payment") public Map<String,Object> testPayment(@PathVariable String id,@RequestBody Map<String,Object> input,Authentication a){synchronized(s){if(!testPayments)throw new ResponseStatusException(HttpStatus.NOT_FOUND);var o=order(id,a);s.require("TEST".equals(o.get("paymentMethod")) && "PAYMENT_PENDING".equals(o.get("status")),"Order is not pending simulation");if(Boolean.TRUE.equals(input.get("success"))){o.put("paymentStatus","PAID");o.put("status","PLACED");}else{o.put("paymentStatus","FAILED");cancelStock(o);o.put("status","CANCELLED");}s.save();return o;}}
 @SuppressWarnings("unchecked") private void cancelStock(Map<String,Object> o){if(!trackStock||"CANCELLED".equals(o.get("status")))return;for(Object line:(List<Object>)o.get("items")){var row=s.obj(line);String key=s.text(row,"productId");var p=s.catalog.cartProduct(key,true);if(p.availableStock()!=null)s.catalog.updateCartStock(key,p.availableStock()+number(row.get("quantity")));}}
 @PostMapping("/contact") public Map<String,Object> contact(@RequestBody Map<String,Object> input){synchronized(s){s.require(!s.text(input,"email").isBlank()&&!s.text(input,"message").isBlank(),"Email and message required");s.require(s.text(input,"message").length()<=5000,"Message too long");var msg=new LinkedHashMap<>(input);msg.put("id",id());msg.put("createdAt",Instant.now().toString());s.map("contacts").put(s.text(msg,"id"),msg);s.save();return Map.of("ok",true,"id",s.text(msg,"id"));}}
 @GetMapping("/admin/products") public List<Models.Product> adminProducts(){return s.catalog.products(true);}
 @PostMapping("/admin/products") public Models.Product createProduct(@RequestBody Models.Product p){return saveProduct(null,p);}
 @PutMapping("/admin/products/{id}") public Models.Product updateProduct(@PathVariable String id,@RequestBody Models.Product p){s.catalog.detail(id,true);return saveProduct(id,p);}
 @PostMapping("/admin/products/validate")
 public void validateUpload(@RequestBody Models.Product p, @RequestParam int files){
  synchronized(s){
   s.require(files>=0 && files+p.imageUrls().size()<=12,"Maximum 12 product images");
   String id=p.id()==null||p.id().isBlank()?null:p.id();
   checkProductLinks(id,p);
   s.catalog.prepareProduct(id,p);
  }
 }
 private void checkProductLinks(String id,Models.Product p){s.require(p.availableStock()==null||p.availableStock()>=0,"Stock cannot be negative");Models.Product previous=id==null?null:s.catalog.detail(id,true);for(String crop:p.cropTags())s.require(s.map("crops").containsKey(crop)||previous!=null&&previous.cropTags().contains(crop),"Unknown linked crop "+crop);for(String pest:p.pestIds())s.require(s.map("pests").containsKey(pest)||previous!=null&&previous.pestIds().contains(pest),"Unknown linked pest "+pest);if ("pest".equals(p.mainSection()) &&
  (previous==null || !"pest".equals(previous.mainSection()) ||
   !previous.cropTags().equals(p.cropTags()) || !previous.pestIds().equals(p.pestIds()))) {
   s.require(p.cropTags().size()==1 && p.pestIds().size()==1 &&
    s.pestBelongsToCrop(p.pestIds().get(0),p.cropTags().get(0)),"Choose one pest linked to the selected crop");
  }
 }
 private Models.Product saveProduct(String id,Models.Product p){synchronized(s){
  checkProductLinks(id,p);
  var out=s.catalog.saveProduct(id,p);if(p.variants().isEmpty()&&p.availableStock()!=null)out=s.catalog.updateStock(out.id(),p.availableStock());s.save();return out;}}
 @DeleteMapping("/admin/products/{id}") public ResponseEntity<Void> archive(@PathVariable String id){synchronized(s){s.catalog.deactivate(id);s.save();return ResponseEntity.noContent().build();}}
 @DeleteMapping("/admin/products/{id}/permanent") public ResponseEntity<Void> deleteProduct(@PathVariable String id){synchronized(s){s.catalog.deleteProduct(id);for(Object cart:s.map("carts").values())s.obj(cart).keySet().removeIf(key->key.equals(id)||key.startsWith(id+"::"));s.save();return ResponseEntity.noContent().build();}}
 @GetMapping("/admin/categories") public List<Models.Category> adminCategories(){return s.catalog.categories(true);}
 @PostMapping("/admin/categories") public Models.Category category(@RequestBody Models.Category c){return category(null,c);}
 @PutMapping("/admin/categories/{id}") public Models.Category category(@PathVariable String id,@RequestBody Models.Category c){synchronized(s){var result=s.catalog.saveCategory(id,c);s.save();return result;}}
 @DeleteMapping("/admin/categories/{id}") public ResponseEntity<Void> deleteCategory(@PathVariable String id){synchronized(s){s.catalog.deleteCategory(id);s.save();return ResponseEntity.noContent().build();}}
 @GetMapping("/admin/orders") public Collection<Object> allOrders(){return new ArrayList<>(s.map("orders").values());}
 @PatchMapping("/admin/orders/{id}/status") public Map<String,Object> status(@PathVariable String id,@RequestBody Map<String,Object> input){synchronized(s){var o=notFound(s.map("orders").get(id));String next=s.text(input,"status"),old=s.text(o,"status");Map<String,List<String>> allowed=Map.of("PLACED",List.of("CONFIRMED","PROCESSING","CANCELLED"),"CONFIRMED",List.of("PROCESSING","SHIPPED","CANCELLED"),"PROCESSING",List.of("SHIPPED","CANCELLED"),"SHIPPED",List.of("DELIVERED"),"PAYMENT_PENDING",List.of("CANCELLED"));s.require(next.equals(old)||allowed.getOrDefault(old,List.of()).contains(next),"Invalid order status transition");if(next.equals("CANCELLED")&&!old.equals(next)){s.require(!"PAID".equals(o.get("paymentStatus")),"Paid order requires a refund integration before cancellation");cancelStock(o);}o.put("status",next);if(next.equals("DELIVERED")&&"COD".equals(o.get("paymentMethod")))o.put("paymentStatus","PAID");s.save();return o;}}
 @GetMapping("/admin/customers") public List<Map<String,Object>> customers(){return s.users().stream().map(u->s.profile(s.text(u,"id"))).toList();}
 @PatchMapping("/admin/customers/{id}") public Map<String,Object> customer(@PathVariable String id,@RequestBody Map<String,Object> input,Authentication a){synchronized(s){var u=notFound(s.map("users").get(id));s.require(!id.equals(uid(a)),"Cannot disable your own account");s.require(!"ADMIN".equals(u.get("role")),"Administrator status changes are not supported here");s.require(input.get("enabled") instanceof Boolean,"enabled must be boolean");u.put("enabled",input.get("enabled"));s.save();return s.profile(id);}}
 @DeleteMapping("/admin/customers/{id}") public ResponseEntity<Void> removeAdmin(@PathVariable String id,Authentication a){synchronized(s){var u=notFound(s.map("users").get(id));s.require(!id.equals(uid(a)),"Cannot remove your own account");s.require("ADMIN".equals(u.get("role")),"This action is only for administrator accounts");long remainingAdmins=s.users().stream().filter(row->"ADMIN".equals(row.get("role"))).filter(row->!id.equals(s.text(row,"id"))).count();s.require(remainingAdmins>0,"Cannot remove the last administrator account");if(s.firebaseMode){FirebaseAuth auth=firebaseAuth.getIfAvailable();if(auth==null)throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Firebase Authentication is unavailable");try{auth.revokeRefreshTokens(id);auth.deleteUser(id);}catch(FirebaseAuthException e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Could not remove the administrator from Firebase Authentication",e);}}s.map("users").remove(id);s.map("addresses").remove(id);s.map("carts").remove(id);s.save();return ResponseEntity.noContent().build();}}
 @GetMapping("/admin/settings") public Map<String,Object> settings(){return s.map("settings");}
 @PutMapping("/admin/settings") public Map<String,Object> settings(@RequestBody Map<String,Object> input){synchronized(s){for(String k:List.of("storeName","contactEmail","supportPhone")){String v=s.text(input,k);s.require(v.length()<255,"Setting too long");s.map("settings").put(k,v);}s.save();return s.map("settings");}}
 @GetMapping("/admin/contacts") public Collection<Object> contacts(){return new ArrayList<>(s.map("contacts").values());}
 @GetMapping("/admin/reports") public Map<String,Object> reports(){synchronized(s){Map<String,Integer> counts=new LinkedHashMap<>();long collected=0;for(Object value:s.map("orders").values()){var o=s.obj(value);counts.merge(s.text(o,"status"),1,Integer::sum);if("PAID".equals(o.get("paymentStatus")))collected+=((Number)o.get("totalPaise")).longValue();}return Map.of("orders",s.map("orders").size(),"customers",s.map("users").size(),"products",s.catalog.products(true).size(),"collectedPaise",collected,"ordersByStatus",counts,"lowStock",s.catalog.products(true).stream().filter(p->p.availableStock()!=null&&p.availableStock()<10).toList());}}
}
