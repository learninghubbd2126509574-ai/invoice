export type InvoiceTemplate = "classic" | "formal";

export interface InvoiceData {
  id: string;
  name: string;
  email: string;
  phone: string;
  referralCode: string;
  teamCode: string;
  teamLeader?: string;
  teamTrainer?: string;
  cashback: string;
  amountPaid: string;
  paymentMethod: "Bkash" | "Nagad" | "Rocket" | "Upay" | "Bank" | "Upi" | "Google pay";
  companyName: string;
  companyWebsite: string;
  transactionId: string;
  date: string;
  logoUrl?: string; // base64 custom company logo
  avatarUrl?: string; // base64 custom profile photo
  template?: InvoiceTemplate; // selected invoice design template
  createdAt?: string; // ISO timestamp when the invoice was created
  regularAdmissionFee?: string; // main admission fee used to calculate Special Discount on the formal invoice
}
