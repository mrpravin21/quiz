// "use client"
// import React from "react";
// type Childrenprops={
//     count:number;
//     oncrease:()=>void;


// }
// export default function CounterChild({count,oncrease}:Childrenprops){
//     return(
//     <div>
//    <h1>from children</h1>
//    <p>{count}</p>
//        <button onClick={oncrease}>add</button>
   
//     </div>
// )}




// type user={
//     id:number;
//     email:string;
//     name:string;
//     address :address
// }
// type address={
//     street:string
// }
// export default function Hi(){
//     const[user,setUser]=useState<user[]>([])
//     const data =[
//   {
//     "id": 1,
//     "name": "John",
//     "email": "john@example.com",
//     "address": [
//       { "street": "First St", "suite": "Apt 1" },
//       { "street": "Second St", "suite": "Apt 2" }
//     ]
//   },
//   {
//     "id": 2,
//     "name": "Alice",
//     "email": "alice@example.com",
//     "address": [
//       { "street": "Third St", "suite": "Apt 3" }
//     ]
//   }
// ]

//     const fetchuser = async ()=>{
//             const res:any = await fetch("https://jsonplaceholder.typicode.com/users");
//             const data:any = await res.json();
//             setUser(data);
//     }
//     useEffect(()=>{
//         fetchuser()
//     },[]);
//     return(
//         <div>
//          {
//             // user.map((apple)=>( <div key={apple.id}>
//             //     <p>apple.name</p>

//             //     </div>)
               
                
//         data.map((mango)=>(
//             <div key={mango.id}>
//                 <p>{mango.name}</p>
//                 {mango.address.map((apple,index)=>(
//                     <p key={index}>{apple.street}</p>
//                 ))}
//                 </div>
//         ))
//          }
//         </div>
//     )
        
// }
"use client"
import { Modal, Button, TextInput } from "@mantine/core";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
type FormValue={
     name: string;
  email: string;
}
type UserFormModalProps={
    opened:boolean;
    onClose:()=>void;
    mode:"create"|"edit";
    editData:FormValue |null;
    onSubmitForm:(data:FormValue)=>void;
}
export default function UserFormModal({opened,onClose,mode,editData,onSubmitForm}:UserFormModalProps){
    const {
        register,
        handleSubmit,
        reset,
        formState:{errors},
    }=useForm<FormValue>();
    useEffect(()=>{
        if(mode==="edit"&&editData){
            reset(editData);
        }
        else{
            reset({name:"",email:""})
        }
    },[mode,editData,reset]);
    const onSubmit=(data:FormValue)=>{
     onSubmitForm(data)
     reset();
    };
    return(
        <Modal opened={opened} onClose={onClose} title={mode==="create"?"create user":"edit user"} centered>
            <form onSubmit={handleSubmit(onSubmit)}>
                <TextInput
                label="name"
                placeholder="enter your name" 
                {...register("name",{required:"enter name"})}
         error={errors.name?.message}
                />

        <TextInput
          mt="sm"
          label="Email"
          placeholder="Enter email"
          {...register("email", {
            required: "Email is required",
            pattern: {
              value: /^\S+@\S+$/i,
              message: "Invalid email format",
            },
          })}
          error={errors.email?.message}
        />
  <Button type="submit">{mode==="create"?"create":"update"}</Button>

            </form>
        </Modal>
    )

}