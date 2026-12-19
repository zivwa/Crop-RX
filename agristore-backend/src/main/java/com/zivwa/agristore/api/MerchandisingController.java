package com.zivwa.agristore.api;
import com.google.cloud.storage.Blob;
import com.google.cloud.storage.Bucket;
import com.google.cloud.storage.StorageException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@RestController @RequestMapping("/api/v1")
@ConditionalOnExpression("'${app.auth-mode:local}' == 'local' or '${app.auth-mode:local}' == 'firebase-commerce'")
public class MerchandisingController {
 private final LocalStore store;private final CatalogService catalog;private final Path media;private final ObjectProvider<Bucket> cloudBucket;
 public MerchandisingController(LocalStore store,CatalogService catalog,@Value("${app.media-dir:./data/uploads}") String mediaDir,ObjectProvider<Bucket> cloudBucket){this.store=store;this.catalog=catalog;this.media=Path.of(mediaDir).toAbsolutePath().normalize();this.cloudBucket=cloudBucket;}
 private Bucket bucket(){Bucket bucket=cloudBucket.getIfAvailable();if(bucket==null)throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Firebase Storage is not configured");return bucket;}
 public record CropStage(String id,String name,String imageUrl,int days){}
 public record Crop(String id,String name,String slug,String imageUrl,String description,List<CropStage> stages,String displayIn){}
 public record Pest(String id,String name,String slug,String imageUrl,String description,String symptoms,List<String> cropIds,String kind){}
 private String slug(String value){if(value==null||!value.matches("[a-z0-9][a-z0-9-]{1,79}"))throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Use a lowercase URL slug");return value;}
 private void image(String url){if(url!=null&&!url.isBlank()&&!url.startsWith("https://")&&!url.startsWith("/api/v1/media/")&&!url.startsWith("/images/")&&!url.matches("/assets/[a-zA-Z0-9_-]+[.](webp|png|jpg|jpeg)"))throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Use an uploaded image or HTTPS URL");}
 private <T> List<T> rows(String group,Class<T> type){synchronized(store){return store.map(group).values().stream().map(v->store.mapper.convertValue(v,type)).toList();}}
 @GetMapping("/crops") public List<Crop> crops(){return rows("crops",Crop.class).stream().sorted(Comparator.comparing(Crop::name)).toList();}
 @GetMapping("/crops/{slug}") public Crop crop(@PathVariable String slug){return crops().stream().filter(c->c.slug().equals(slug)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Crop not found"));}
 @GetMapping("/crops/{slug}/pests") public List<Pest> cropPests(@PathVariable String slug){crop(slug);return pests().stream().filter(p->p.cropIds()!=null&&p.cropIds().contains(slug)).toList();}
 @GetMapping("/pests") public List<Pest> pests(){return rows("pests",Pest.class).stream().sorted(Comparator.comparing(Pest::name)).toList();}
 @GetMapping("/pests/{slug}") public Pest pest(@PathVariable String slug){return pests().stream().filter(p->p.slug().equals(slug)).findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Pest not found"));}
 @GetMapping("/pests/{slug}/products") public List<Models.Product> pestProducts(@PathVariable String slug){pest(slug);return catalog.matching(null,null,null,slug);}
 @GetMapping("/crops/{slug}/products") public List<Models.Product> cropProducts(@PathVariable String slug){crop(slug);return catalog.matching(null,null,slug,null);}
 @GetMapping("/admin/crops") public List<Crop> adminCrops(){return crops();}
 @PostMapping("/admin/crops") public Crop createCrop(@RequestBody Crop value){return saveCrop(null,value);}
 @PutMapping("/admin/crops/{id}") public Crop updateCrop(@PathVariable String id,@RequestBody Crop value){return saveCrop(id,value);}
 private Crop saveCrop(String id,Crop value){
  if(value==null||value.name()==null||value.name().isBlank()||value.name().length()>120)
   throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Crop name required");
  String key=slug(id==null?value.slug():id);
  image(value.imageUrl());
  synchronized(store){
   Object previous=store.map("crops").get(key);
   if(id==null && previous!=null)throw new ResponseStatusException(HttpStatus.CONFLICT,"A crop with this slug already exists");
   if(id!=null && previous==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Crop not found");
   List<CropStage> stages=value.stages();
   if(stages==null && previous!=null) stages=store.mapper.convertValue(previous,Crop.class).stages();
   if(stages!=null){
    store.require(stages.size()<=30,"A crop can have up to 30 stages");
    Set<String> stageIds=new HashSet<>();
    List<CropStage> validated=new ArrayList<>();
    for(CropStage stage:stages){
     store.require(stage!=null && stage.id()!=null && stage.id().matches("[a-zA-Z0-9-]{1,80}") && stageIds.add(stage.id()),"Each stage must have a unique ID");
     store.require(stage.name()!=null && !stage.name().isBlank() && stage.name().length()<=120,"A stage name is required");
     store.require(stage.days()>=1 && stage.days()<=3650,"Stage length must be 1 to 3650 days");
     image(stage.imageUrl());
     validated.add(new CropStage(stage.id(),stage.name().trim(),Objects.toString(stage.imageUrl(),"").trim(),stage.days()));
    }
    stages=List.copyOf(validated);
   }
   String description=Objects.toString(value.description(),"").trim();
   store.require(description.length()<=4000,"Crop description is limited to 4000 characters");
   String displayIn=value.displayIn();
   if(displayIn==null && previous!=null) displayIn=store.mapper.convertValue(previous,Crop.class).displayIn();
   if(displayIn==null) displayIn="both";
   store.require(Set.of("both","crop-kit","pest-control").contains(displayIn),"Choose a valid crop display section");
   Crop saved=new Crop(key,value.name().trim(),key,value.imageUrl(),description,stages,displayIn);
   store.map("crops").put(key,saved);store.save();return saved;
  }
 }
 @DeleteMapping("/admin/crops/{id}") public ResponseEntity<Void> deleteCrop(@PathVariable String id){synchronized(store){if(!store.map("crops").containsKey(id))throw new ResponseStatusException(HttpStatus.NOT_FOUND);if(catalog.products(true).stream().anyMatch(product->product.cropTags().contains(id)))throw new ResponseStatusException(HttpStatus.CONFLICT,"Unlink products from this crop before deleting it");store.map("crops").remove(id);for(Pest p:pests())if(p.cropIds()!=null&&p.cropIds().contains(id)){List<String> remaining=new ArrayList<>(p.cropIds());remaining.remove(id);store.map("pests").put(p.id(),new Pest(p.id(),p.name(),p.slug(),p.imageUrl(),p.description(),p.symptoms(),remaining,p.kind()));}store.save();}return ResponseEntity.noContent().build();}
 @GetMapping("/admin/pests") public List<Pest> adminPests(){return pests();}
 @PostMapping("/admin/pests") public Pest createPest(@RequestBody Pest value){return savePest(null,value);}
 @PutMapping("/admin/pests/{id}") public Pest updatePest(@PathVariable String id,@RequestBody Pest value){return savePest(id,value);}
 private Pest savePest(String id,Pest value){
  if(value==null||value.name()==null||value.name().isBlank()||value.name().length()>120)
   throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Pest or disease name required");
  String key=slug(id==null?value.slug():id);
  image(value.imageUrl());
  List<String> cropIds=value.cropIds()==null?List.of():value.cropIds().stream().distinct().toList();
  synchronized(store){
   Object previous=store.map("pests").get(key);
   if(id==null && previous!=null)throw new ResponseStatusException(HttpStatus.CONFLICT,"A pest or disease with this slug already exists");
   if(id!=null && previous==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Pest or disease not found");
   String kind=value.kind();
   if(kind==null && previous!=null)kind=store.mapper.convertValue(previous,Pest.class).kind();
   if(kind==null)kind="pest";
   store.require("pest".equals(kind)||"disease".equals(kind),"Choose Pest or Disease");
   store.require(!cropIds.isEmpty(),"Link at least one crop");
   for(String crop:cropIds)store.require(store.map("crops").containsKey(crop),"Unknown crop "+crop);
   Pest saved=new Pest(key,value.name().trim(),key,value.imageUrl(),Objects.toString(value.description(),""),Objects.toString(value.symptoms(),""),cropIds,kind);
   store.map("pests").put(key,saved);store.save();return saved;
  }
 }
 @DeleteMapping("/admin/pests/{id}") public ResponseEntity<Void> deletePest(@PathVariable String id){synchronized(store){if(store.map("pests").remove(id)==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND);for(Models.Product p:catalog.products(true))if(p.pestIds().contains(id)){List<String> linked=new ArrayList<>(p.pestIds());linked.remove(id);catalog.saveProduct(p.id(),p.withPests(linked));}store.save();}return ResponseEntity.noContent().build();}
 public record Brand(String name, String imageUrl, List<String> placements) {}

 @GetMapping("/brands")
 public List<Brand> brands() {
  return rows("brands", Brand.class).stream()
    .sorted(Comparator.comparing(Brand::name, String.CASE_INSENSITIVE_ORDER)).toList();
 }

 @PostMapping(value="/admin/brands", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
 public Brand saveBrand(@RequestParam String name, @RequestParam List<String> placements,
                        @RequestPart(value="file", required=false) MultipartFile file) throws IOException {
  String displayName = name.strip();
  store.require(!displayName.isBlank() && displayName.length() <= 120, "Enter a brand name");
  store.require(!placements.isEmpty() && Set.of("top", "seeds", "pesticides").containsAll(placements),
                "Choose a valid brand section");
  String key = displayName.toLowerCase(Locale.ROOT);
  String uploaded = null;
  if (file != null && !file.isEmpty()) {
   store.require(file.getSize() <= 5 * 1024 * 1024, "Choose a logo up to 5 MB");
   byte[] bytes = file.getBytes();
   String extension = imageExtension(bytes);
   String path = "Brands/" + UUID.randomUUID() + "." + extension;
   writeCarouselMedia(path, bytes, imageContentType(extension));
   uploaded = carouselMediaUrl(path);
  }
  synchronized (store) {
   Object previous = store.map("brands").get(key);
   String logo = uploaded;
   if (logo == null) logo = previous == null ? "" : store.mapper.convertValue(previous, Brand.class).imageUrl();
   Brand brand = new Brand(displayName, logo, placements.stream().distinct().toList());
   store.map("brands").put(key, brand);
   store.save();
   return brand;
  }
 }

 private static final List<String> DEAL_FOLDERS=List.of("Cotton","Groundnut","Chilli","Flower");
 private static final List<String> BANNER_FOLDERS=List.of("Deals of the Day","Seasonal Offers","Crop Kits","Top Brands");
 public record DealSlide(String imageUrl,String posterUrl){}
 @GetMapping("/deal-slides")
 public Map<String,Object> dealSlides(){
  synchronized(store){
   return new LinkedHashMap<>(slideSettings("dealSlides"));
  }
 }
 private Map<String,Object> slideSettings(String key){
  Object saved=store.map("settings").get(key);
  return saved==null?new LinkedHashMap<>():store.mapper.convertValue(saved,new com.fasterxml.jackson.core.type.TypeReference<Map<String,Object>>(){});
 }
 @PostMapping(value="/admin/deal-slides/{slot}",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
 public DealSlide replaceDealSlide(@PathVariable int slot,@RequestPart("file") MultipartFile file) throws IOException {
  store.require(slot>=1&&slot<=4,"Choose a slide from 1 to 4");
  store.require(!file.isEmpty()&&file.getSize()<=5*1024*1024,"Choose a GIF up to 5 MB");
  byte[] gif=file.getBytes();
  String header=gif.length<6?"":new String(gif,0,6,java.nio.charset.StandardCharsets.US_ASCII);
  store.require(header.equals("GIF87a")||header.equals("GIF89a"),"Choose a valid GIF file");
  try(var input=new java.io.ByteArrayInputStream(gif);
      var stream=javax.imageio.ImageIO.createImageInputStream(input);
      var poster=new java.io.ByteArrayOutputStream()){
   var reader=javax.imageio.ImageIO.getImageReadersByFormatName("gif").next();
   try{
    reader.setInput(stream);
    int width=reader.getWidth(0),height=reader.getHeight(0);
    store.require(width>0&&height>0&&width<=4096&&height<=4096&&(long)width*height<=8_000_000,"GIF dimensions are too large");
    javax.imageio.ImageIO.write(reader.read(0),"png",poster);
   }catch(javax.imageio.IIOException e){
    throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"This GIF could not be decoded",e);
   }finally{reader.dispose();}
   String path="Deals of the Day/"+DEAL_FOLDERS.get(slot-1)+"/"+UUID.randomUUID();
   writeCarouselMedia(path+".gif",gif,"image/gif");
   writeCarouselMedia(path+".png",poster.toByteArray(),"image/png");
   DealSlide slide=new DealSlide(carouselMediaUrl(path+".gif"),carouselMediaUrl(path+".png"));
   synchronized(store){
    var slides=slideSettings("dealSlides");
    slides.put(String.valueOf(slot),slide);
    store.map("settings").put("dealSlides",slides);
    store.save();
   }
   return slide;
  }
 }
 @GetMapping("/home-banners")
 public Map<String,Object> homeBanners(){
  synchronized(store){return slideSettings("homeBanners");}
 }
 @PostMapping(value="/admin/home-banners/{slot}",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
 public DealSlide replaceHomeBanner(@PathVariable int slot,@RequestPart("file") MultipartFile file) throws IOException {
  store.require(slot>=1&&slot<=4,"Choose a banner from 1 to 4");
  store.require(!file.isEmpty()&&file.getSize()<=5*1024*1024,"Choose an image up to 5 MB");
  byte[] bytes=file.getBytes();
  String extension=imageExtension(bytes);
  String path="Homepage Banners/"+BANNER_FOLDERS.get(slot-1)+"/"+UUID.randomUUID()+"."+extension;
  writeCarouselMedia(path,bytes,imageContentType(extension));
  String url=carouselMediaUrl(path);
  DealSlide banner=new DealSlide(url,url);
  synchronized(store){
   var banners=slideSettings("homeBanners");
   banners.put(String.valueOf(slot),banner);
   store.map("settings").put("homeBanners",banners);
   store.save();
  }
  return banner;
 }
 private String imageExtension(byte[] bytes){
  if(bytes.length>7&&(bytes[0]&255)==137&&(bytes[1]&255)==80&&(bytes[2]&255)==78&&(bytes[3]&255)==71)return "png";
  if(bytes.length>3&&(bytes[0]&255)==255&&(bytes[1]&255)==216&&(bytes[2]&255)==255)return "jpg";
  if(bytes.length>11&&new String(bytes,0,4,java.nio.charset.StandardCharsets.US_ASCII).equals("RIFF")&&new String(bytes,8,4,java.nio.charset.StandardCharsets.US_ASCII).equals("WEBP"))return "webp";
  throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Only PNG, JPEG and WebP images are accepted");
 }
 private String imageContentType(String extension){
  return "image/"+(extension.equals("jpg")?"jpeg":extension);
 }
 private void writeCarouselMedia(String path,byte[] bytes,String mime) throws IOException {
  if(store.firebaseMode){
   try{bucket().create(path,bytes,mime);}
   catch(StorageException e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Firebase Storage upload failed",e);}
  }else{
   Path destination=media.resolve(path);
   Files.createDirectories(destination.getParent());
   Files.write(destination,bytes,StandardOpenOption.CREATE_NEW);
  }
 }
 private String carouselMediaUrl(String path){
  return "/api/v1/media/asset?path="+java.net.URLEncoder.encode(path,java.nio.charset.StandardCharsets.UTF_8);
 }
 @PostMapping(value="/admin/media",consumes=MediaType.MULTIPART_FORM_DATA_VALUE) public Map<String,String> upload(@RequestPart("file") MultipartFile file,
  @RequestParam(defaultValue="") String section, @RequestParam(defaultValue="") String type,
  @RequestParam(defaultValue="") String crop, @RequestParam(defaultValue="") String pest,
  @RequestParam(defaultValue="") String product, @RequestParam(defaultValue="") String stage) throws IOException {
  String directory = section.isBlank() ? "" : productMediaDirectory(section, type, crop, pest, product, stage);
  if(file.isEmpty()||file.getSize()>5*1024*1024)throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Image must be 1 byte to 5 MB");
  byte[] bytes=file.getBytes();
  String extension=imageExtension(bytes);
  String mime=imageContentType(extension);
  String filename=UUID.randomUUID()+"."+extension;
  String objectName = directory.isEmpty() ? "media/" + filename : directory + "/" + filename;
  if(store.firebaseMode){
   try{bucket().create(objectName,bytes,mime);}
   catch(StorageException e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Firebase Storage upload failed",e);}
  }else{
   Path destination = media.resolve(directory.isEmpty() ? filename : objectName).normalize();
   if (!destination.startsWith(media)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid upload location");
   Files.createDirectories(destination.getParent());
   Files.write(destination,bytes,StandardOpenOption.CREATE_NEW);
  }
  String url = directory.isEmpty() ? "/api/v1/media/" + filename :
   "/api/v1/media/asset?path=" + java.net.URLEncoder.encode(objectName,java.nio.charset.StandardCharsets.UTF_8);
  return Map.of("url",url,"contentType",mime);
 }
 private static final Map<String,String> PRODUCT_FOLDERS = Map.ofEntries(
  Map.entry("pest","pest-control"),Map.entry("kits","crop-kits"),
  Map.entry("categories","categories"),Map.entry("store","store"),
  Map.entry("npk-store","npk-store"),Map.entry("store-seeds","store-seeds"),
  Map.entry("organic","organic"),Map.entry("nutrients","nutrients"),
  Map.entry("seeds","seeds"),Map.entry("insecticides","insecticides"),
  Map.entry("fungicides","fungicides"),Map.entry("herbicides","herbicides"),
  Map.entry("growth-promoters","growth-promoters"),
  Map.entry("npk-micronutrients","npk-micronutrients"));
 private static final Map<String,String> CATEGORY_FOLDERS=Map.of(
  "seeds","Seeds","insecticides","Insecticides","fungicides","Fungicides","herbicides","Herbicides",
  "growth-promoters","Growth Promoters","nutrients","Nutrients","npk","N.P.K",
  "npk-micronutrients","N.P.K");
 private String folderSegment(String value){
  String name=value==null?"":value.trim();
  store.require(name.matches("[\\p{L}\\p{N}][\\p{L}\\p{N} ._-]{0,79}")&&!name.endsWith("."),"Use a folder name with up to 80 letters, numbers, spaces, dots, hyphens or underscores");
  return name;
 }
 private String cropFolder(String crop){
  Crop row=rows("crops",Crop.class).stream().filter(c->c.slug().equals(crop)).findFirst()
   .orElseThrow(()->new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Choose a valid crop"));
  return crop.equals("rice")?"Rice":folderSegment(row.name());
 }
 private String productMediaDirectory(String section,String type,String crop,String pest,String product,String stage) {
  synchronized(store){
   return switch(section){
    case "categories" -> "Categories/"+folderSegment(CATEGORY_FOLDERS.get(type))+"/"+folderSegment(product);
    case "kits" -> {
     Crop selected=crop(crop);
     String directory = selected.stages() == null
      ? folderSegment(stageFolder(stage))
      : selected.stages().stream().filter(item->item.id().equals(stage))
       .findFirst().map(item->folderSegment(stageFolder(item.name())))
       .orElseThrow(()->new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Choose a growth stage for this crop"));
     yield "Complete Crop Kit/"+cropFolder(crop)+"/"+directory+"/"+folderSegment(product);
    }
    case "pest" -> {
     store.require(store.pestBelongsToCrop(pest,crop),"Choose a pest linked to the crop");
     yield "Pest control/"+cropFolder(crop)+"/"+folderSegment(pest(pest).name())+"/"+folderSegment(product);
    }
    case "seeds","insecticides","fungicides","herbicides","growth-promoters","npk-micronutrients" ->
     "Categories/"+folderSegment(CATEGORY_FOLDERS.get(section))+"/"+folderSegment(product);
    case "nutrients" -> "Crop Nutrition/"+folderSegment(product);
    case "organic" -> "Organic and Natural Farming Kit/"+folderSegment(product);
    case "store","npk-store","store-seeds" -> "Store/"+folderSegment(product);
    case "crop-image" -> "Complete Crop Kit/"+folderSegment(crop)+"/_crop-images";
    case "stage-image" -> "Complete Crop Kit/"+folderSegment(crop)+"/"+folderSegment(stageFolder(stage))+"/_stage-images";
    case "pest-image" -> "Pest control/"+cropFolder(crop)+"/"+folderSegment(pest)+"/_guide-images";
    default -> throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Choose a valid upload section");
   };
  }
 }
 private String stageFolder(String name){
  return name.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}]+","-").replaceAll("^-|-$","");
 }
 @GetMapping("/media/{filename}") public ResponseEntity<byte[]> media(@PathVariable String filename) throws IOException {
  if(!filename.matches("[a-f0-9-]{36}\\.(png|jpg|webp)"))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  Path path=media.resolve(filename);byte[] bytes;
  if(Files.isRegularFile(path))bytes=Files.readAllBytes(path);
  else if(store.firebaseMode){
   try{Blob blob=bucket().get("media/"+filename);if(blob==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND);bytes=blob.getContent();}
   catch(StorageException e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Firebase Storage read failed",e);}
  }else throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  MediaType type=filename.endsWith(".png")?MediaType.IMAGE_PNG:filename.endsWith(".jpg")?MediaType.IMAGE_JPEG:MediaType.parseMediaType("image/webp");
  return ResponseEntity.ok().contentType(type).cacheControl(CacheControl.maxAge(java.time.Duration.ofDays(30))).body(bytes);
 }
 /** Backward compatibility for existing catalog image links saved as /media/asset?path=Categories/... */
 @GetMapping(value="/media/asset",params="path") public ResponseEntity<byte[]> legacyMediaAsset(@RequestParam String path) throws IOException {
  String objectName=path==null?"":path.trim().replace('\\','/');
  if(objectName.isBlank()||objectName.length()>1024||objectName.startsWith("/")||objectName.indexOf('\0')>=0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  String[] segments=objectName.split("/",-1);
  for(String segment:segments)if(segment.isBlank()||segment.equals(".")||segment.equals(".."))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  boolean knownImageFolder=List.of("Brands/","Categories/","Pest control/","Complete Crop Kit/","Store/","Organic and Natural Farming Kit/","Nutrient Management/","Crop Nutrition/").stream().anyMatch(objectName::startsWith);
  boolean productImage = objectName.matches("product-images/(?:[a-z0-9-]{1,80}/){2,4}[a-f0-9-]{36}[.](png|jpg|webp)")
   && PRODUCT_FOLDERS.containsValue(segments[1]);
  boolean dealImage=objectName.matches("Deals of the Day/slide-[1-4]/[a-f0-9-]{36}[.](gif|png)");
  boolean bannerImage=objectName.matches("Homepage Banners/banner-[1-4]/[a-f0-9-]{36}[.](png|jpg|webp)");
  if(segments.length==3){
   dealImage |= segments[0].equals("Deals of the Day") && DEAL_FOLDERS.contains(segments[1])
    && segments[2].matches("[a-f0-9-]{36}[.](gif|png|webp)");
   bannerImage |= segments[0].equals("Homepage Banners") && BANNER_FOLDERS.contains(segments[1])
    && segments[2].matches("[a-f0-9-]{36}[.](png|jpg|webp)");
  }
  if((!knownImageFolder && !productImage && !dealImage && !bannerImage)||objectName.chars().anyMatch(Character::isISOControl)||!objectName.matches("(?i).+\\.(png|jpe?g|webp|gif|avif)"))throw new ResponseStatusException(HttpStatus.NOT_FOUND);

  byte[] bytes;String storedType=null;
  if(store.firebaseMode){
   try{Blob blob=bucket().get(objectName);if(blob==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND);bytes=blob.getContent();storedType=blob.getContentType();}
   catch(StorageException e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Firebase Storage image read failed",e);}
  }else{
   Path file=media.resolve(objectName).normalize();
   if(!file.startsWith(media)||!Files.isRegularFile(file))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
   bytes=Files.readAllBytes(file);
  }
  MediaType type;
  try{type=storedType==null||storedType.isBlank()?MediaTypeFactory.getMediaType(objectName).orElse(MediaType.APPLICATION_OCTET_STREAM):MediaType.parseMediaType(storedType);}
  catch(IllegalArgumentException e){type=MediaTypeFactory.getMediaType(objectName).orElse(MediaType.APPLICATION_OCTET_STREAM);}
  return ResponseEntity.ok().contentType(type).cacheControl(CacheControl.maxAge(java.time.Duration.ofDays(30))).body(bytes);
 }
}
