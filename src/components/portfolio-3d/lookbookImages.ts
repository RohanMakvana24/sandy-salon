import texturedCropImg from '../../assets/images/cut_textured_crop_1797492616313.jpg';
import classicTaperImg from '../../assets/images/cut_classic_taper_1797492617699.jpg';
import modernPompadourImg from '../../assets/images/cut_modern_pompadour_1797492618182.jpg';
import precisionBeardImg from '../../assets/images/cut_precision_beard_1797492616645.jpg';
import contemporaryStylingImg from '../../assets/images/cut_contemporary_styling_1797492618148.jpg';
import signatureTransformationImg from '../../assets/images/cut_signature_transformation_1797492618317.jpg';

const CUT_PORTRAIT_MAP: Record<string, string> = {
  'textured-crop': texturedCropImg,
  'classic-taper': classicTaperImg,
  'modern-pompadour': modernPompadourImg,
  'precision-beard': precisionBeardImg,
  'contemporary-styling': contemporaryStylingImg,
  'signature-transformation': signatureTransformationImg,
};

export function getCutPortraitUrl(id: string, fallbackUrl: string): string {
  return CUT_PORTRAIT_MAP[id] || fallbackUrl;
}
