import axios from "axios";

export async function createUser(newUser: {clerkUserId: string; firstName: string; lastName: string; email: string; userType?: string;}) {
  const response = await axios.post(`http://localhost:3000/api/v1/users/create`, newUser, {
    headers: { "x-internal-api-key": process.env.INTERNAL_API_KEY || "" },
  });
  console.log("response", response)
  return response.data;
}