
export type contactType ={
    address:string;
    number:string;
    email:string;
}
export type Item = {
  patient_id: string;          // or number — depends on your data.json
  patient_name: string;
  age: string;
  photo_url: string;
  contact:contactType[];
  medical_issue: string;
};
