// "use client"
// import  { useState } from "react";
// import {useForm} from "react-hook-form";
// import CounterChild from "./child/page";
// import { useRouter } from "next/navigation";

// export default function Trial(){
//     const router =useRouter();
//     const[data,setData]=useState<number>(0);
//     const increaseCount=()=>{
//         setData(data+1)
//     }
//   const handleRoute =()=>{
//     router.push("/form/child")
//   }
//     return(
//         <div>
//             <h1>
//                 this is your parent props
//             </h1>
//             <button onClick={increaseCount} >increase</button>
//             <p>{data}</p>
//         <button onClick={handleRoute}>next</button>

//                         <CounterChild count ={data} />
//         </div>
//     )

// }
// "use client"
// import React from "react"
// import {useState} from "react"
// import CounterChild from "./child/page";
// export default function Hello(){
//     const [counter,setCounter]=useState<number>(0);
//     const handleIncrease=()=>{
//         setCounter(counter+1)
//     }
//     return(
//         <div>
//             hello this is your parents
//             <p>{counter}</p>

//    <CounterChild 
//     count={counter}
//     oncrease={handleIncrease}
//     />
//         </div>
     
//     )

// }
// "use client"
// import React from "react";
// import { useState,useEffect } from "react";
// type user={
//     id:number;
//     name:string;
//     email:string;
//     address:address;
// }
// type address={
//     suite:string;
//     street:string;

// }
// export default function Hello(){
//     const [user,setUser]=useState<user[]>([]);
//     const [count,setCount]=useState(1);
//     const [loading,setLoading]=useState(true);
//     const handleUser=()=>{
//         setCount(count+1);
//     }
//     useEffect(()=>{
//  const fetchuser = async() =>{
//     const res=await fetch("https://jsonplaceholder.typicode.com/users");
//     const data:user[]=await res.json();
//     setUser(data);
//     setLoading(false)

//     }
//     fetchuser()
//     },[count]);
//     if(loading){
//            return <p>Loading users...</p>;
//     }
//     return(
//         <div>
//             <h1>user table</h1>
//             {user.map((user)=>(
//                 <div key={user.id}>
//                     <p>{user.name}</p>
//                     <p>{user.email}</p>
//                     <p>{user.address.street}</p>
//                     </div>
//             ))}
//             <button onClick={handleUser}>update</button>
//         </div>
//     )



// }
// 
"use client"
import React from "react";
import { useState } from "react";
import UserFormModal from "./child/page";
    type user={
        name:string;
        email:string;
    }
export default function Hello(){
const [opened,setOpened]=useState(false);
const [mode,setMode]=useState<"create"|"edit">("create");
const[edit,setEditData]=useState<user |null>(null);
const existinguser:user ={
    name:"rohan",
    email:"rohan@Gmail.com",
}
const openEdit =()=>{
    setMode("edit");
    setEditData(existinguser);
    setOpened(true);
}
const openCreate=()=>{
    setMode("create");
    setEditData(null);
    setOpened(true);
}
const handleFormSubmit =(data:any)=>{
    if(mode=="create"){
        console.log(data,"user created");
    }else {
      console.log("Editing user:", data);
    }
    setOpened(false);
};
return(
    <div>
        <button onClick={openCreate}>create</button>
        <button onClick={openEdit}>edit</button>
       <UserFormModal
        opened={opened}
        onClose={()=>setOpened(false)}
        mode={mode}
        editData={edit}
        onSubmitForm={handleFormSubmit}
        />
    </div>
)
}