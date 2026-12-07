import { notFound } from "next/navigation";

/**
 * Eşleşmeyen site adresleri.
 *
 * Bu yakalayıcı olmadan Next, bilinmeyen adreste kök 404'e düşüyor ve sayfa
 * menüsüz/altbölümsüz çıkıyordu. Burada notFound() çağrılınca [locale]
 * düzeni ve site 404 sayfası devreye girer.
 */
export default function CatchAll(): never {
  notFound();
}
