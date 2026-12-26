function validateForm(){
  
    // console.log(document.getElementById("FirstName").value);
    // console.log(document.getElementById("LastName").value);
    // console.log(document.getElementById("emailId").value);
    // console.log(document.getElementById("password").value);
    // return false;
//    alert("Form Submitted Successfully");
const userData ={
    FirstName :document.getElementById("FirstName").value,
    LastName :document.getElementById("LastName").value,
    emailId :document.getElementById("emailId").value,
    password:document.getElementById("password").value
}
console.log(userData);

const response=fetch("http://localhost:3000/register",{
method :"post" , headers:{"content-type":"application/json"},body:json.stringfy(userData)
    
})
const result = response.json();
console.log(result);
return false;
}




