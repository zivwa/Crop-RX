import { Link } from "react-router-dom";
import { ResilientImage } from "../../components/ResilientImage";


export default function Brand() {
  return (
    <Link to="/" className="brand commerce-brand" aria-label="CropRx home">
      <ResilientImage src="/storefront-assets/croprx-logo.webp" alt="CropRx" width={300} height={84} />
    </Link>
  );
}
