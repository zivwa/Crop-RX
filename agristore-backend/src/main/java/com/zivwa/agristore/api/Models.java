package com.zivwa.agristore.api;
import java.util.*;
public class Models {
 public record Category(String id,String name,String slug,boolean active,int sortOrder,String description){}
 public record TextItem(String heading,String description){}
 public record Dosage(String cropCategory,String majorTargetCrops,String targetPests,String dosagePerAcre,String waterPerAcre){}
 public record UseRow(List<String> cells) {}
 public record ProductDetails(String tagline, String howItWorks, String application,
   String dosageGuidance, String cropSuitability, String videoUrl, String labelUrl,
   List<TextItem> passport, List<TextItem> faqs, String imageFolder, String cropStageId,
   @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) List<UseRow> dosageTable) {
  public ProductDetails {
   passport = passport == null ? List.of() : List.copyOf(passport);
   faqs = faqs == null ? List.of() : List.copyOf(faqs);
  }
 }
 public record Variant(String sku,String packSize,long mrpPaise,long pricePaise,Integer stock){}
 public record Product(String id,String sku,String name,String description,String brand,long pricePaise,String currency,Integer availableStock,boolean active,List<String> categoryIds,List<String> imageUrls,List<String> cropTags,List<String> nutrientTags,
  String slug,String mainSection,String subCategory,String technicalContent,String classification,String toxicity,List<Variant> variants,List<TextItem> benefits,List<Dosage> dosages,List<TextItem> sprayTimes,List<TextItem> precautions,List<String> pestIds,boolean featured,List<String> seasonTags,List<String> offerSections,ProductDetails details){
  public Product {categoryIds=categoryIds==null?List.of():List.copyOf(categoryIds);imageUrls=imageUrls==null?List.of():List.copyOf(imageUrls);cropTags=cropTags==null?List.of():List.copyOf(cropTags);nutrientTags=nutrientTags==null?List.of():List.copyOf(nutrientTags);variants=variants==null?List.of():List.copyOf(variants);benefits=benefits==null?List.of():List.copyOf(benefits);dosages=dosages==null?List.of():List.copyOf(dosages);sprayTimes=sprayTimes==null?List.of():List.copyOf(sprayTimes);precautions=precautions==null?List.of():List.copyOf(precautions);pestIds=pestIds==null?List.of():List.copyOf(pestIds);seasonTags=seasonTags==null?List.of():List.copyOf(seasonTags);offerSections=offerSections==null?List.of():List.copyOf(offerSections);}
  public Product(String id,String sku,String name,String description,String brand,long pricePaise,String currency,Integer availableStock,boolean active,List<String> categoryIds,List<String> imageUrls,List<String> cropTags,List<String> nutrientTags){
   this(id,sku,name,description,brand,pricePaise,currency,availableStock,active,categoryIds,imageUrls,cropTags,nutrientTags,null,null,null,null,null,null,List.of(),List.of(),List.of(),List.of(),List.of(),List.of(),false,List.of(),List.of(),null);
  }
  public Product withStock(int stock){return new Product(id,sku,name,description,brand,pricePaise,currency,stock,active,categoryIds,imageUrls,cropTags,nutrientTags,slug,mainSection,subCategory,technicalContent,classification,toxicity,variants,benefits,dosages,sprayTimes,precautions,pestIds,featured,seasonTags,offerSections,details);}
  public Product withActive(boolean visible){return new Product(id,sku,name,description,brand,pricePaise,currency,availableStock,visible,categoryIds,imageUrls,cropTags,nutrientTags,slug,mainSection,subCategory,technicalContent,classification,toxicity,variants,benefits,dosages,sprayTimes,precautions,pestIds,featured,seasonTags,offerSections,details);}
  public Product withPests(List<String> linked){return new Product(id,sku,name,description,brand,pricePaise,currency,availableStock,active,categoryIds,imageUrls,cropTags,nutrientTags,slug,mainSection,subCategory,technicalContent,classification,toxicity,variants,benefits,dosages,sprayTimes,precautions,linked,featured,seasonTags,offerSections,details);}
 }
 public record ProductPage(List<Product> items,String nextCursor){}
 public record CartItem(String productId,int quantity,String name,long unitPricePaise,long lineTotalPaise,Integer availableStock,boolean active,String imageUrl){}
 public record Cart(List<CartItem> items,long itemsSubtotalPaise,String currency){}
 public record Address(String id,String recipientName,String phone,String line1,String line2,String city,String stateCode,String pincode,String countryCode){}
 public record AddressInput(String recipientName,String phone,String line1,String line2,String city,String stateCode,String pincode,String countryCode){}
}
