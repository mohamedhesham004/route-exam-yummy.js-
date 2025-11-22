
const touched = {
  name:false,email:false,phone:false,age:false,password:false,repassword:false
};

// Field references
const nameInput = document.getElementById('nameInput');
const emailInput = document.getElementById('emailInput');
const phoneInput = document.getElementById('phoneInput');
const ageInput = document.getElementById('ageInput');
const passwordInput = document.getElementById('passwordInput');
const repasswordInput = document.getElementById('repasswordInput');
const submitBtn = document.getElementById('submitBtn');

// Validation functions
function nameValidation(){ return /^[a-zA-Z ]+$/.test(nameInput.value.trim()); }
function emailValidation(){ return /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,})$/.test(emailInput.value.trim()); }
function phoneValidation(){ return /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(phoneInput.value.trim()); }
function ageValidation(){ return /^(0?[1-9]|[1-9][0-9]|1[0-9]{2}|200)$/.test(ageInput.value.trim()); }
function passwordValidation(){ return /^(?=.*\d)(?=.*[a-z])[0-9a-zA-Z]{8,}$/.test(passwordInput.value); }
function repasswordValidation(){ return repasswordInput.value === passwordInput.value && passwordValidation(); }

function toggleAlert(id, valid, touchedField){
  const el = document.getElementById(id);
  if(!el) return;
  if(!touchedField) return; 
  el.classList.toggle('d-none', valid);
  el.classList.toggle('d-block', !valid);
}

function validateAll(){
  toggleAlert('nameAlert', nameValidation(), touched.name);
  toggleAlert('emailAlert', emailValidation(), touched.email);
  toggleAlert('phoneAlert', phoneValidation(), touched.phone);
  toggleAlert('ageAlert', ageValidation(), touched.age);
  toggleAlert('passwordAlert', passwordValidation(), touched.password);
  toggleAlert('repasswordAlert', repasswordValidation(), touched.repassword);

  const allValid = nameValidation() && emailValidation() && phoneValidation() && ageValidation() && passwordValidation() && repasswordValidation();
  if(submitBtn) submitBtn.disabled = !allValid;
}

const fields = [nameInput,emailInput,phoneInput,ageInput,passwordInput,repasswordInput].filter(Boolean);
fields.forEach(inp => {
  inp.addEventListener('focus', () => { touched[inp.id.replace('Input','')] = true; });
  inp.addEventListener('keyup', validateAll);
  inp.addEventListener('change', validateAll);
});

if(submitBtn){
  submitBtn.addEventListener('click', e => {
    e.preventDefault();
    if(submitBtn.disabled) return;
    alert('Form submitted successfully!');
  });
}


try {
  const navEntry = performance.getEntriesByType('navigation')[0];
  if(navEntry && navEntry.type === 'reload') {
    window.location.href = 'index.html';
  }
} catch(e) {  }
