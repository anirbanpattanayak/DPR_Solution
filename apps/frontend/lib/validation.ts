export type SignupValues = {
  name: string;
  email: string;
  password: string;
};

export type LoginValues = {
  email: string;
  password: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(name: string) {
  if (!name.trim()) return "Name is required.";
  if (name.trim().length < 2) return "Name must be at least 2 characters.";
  return "";
}

export function validateEmail(email: string) {
  if (!email.trim()) return "Email is required.";
  if (!emailPattern.test(email)) return "Enter a valid email address.";
  return "";
}

export function validatePassword(password: string) {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must include a lowercase letter.";
  if (!/[0-9]/.test(password)) return "Password must include a number.";
  return "";
}

export function validateSignup(values: SignupValues) {
  return {
    name: validateName(values.name),
    email: validateEmail(values.email),
    password: validatePassword(values.password)
  };
}

export function validateLogin(values: LoginValues) {
  return {
    email: validateEmail(values.email),
    password: values.password ? "" : "Password is required."
  };
}
