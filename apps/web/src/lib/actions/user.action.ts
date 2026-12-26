import axios from "axios";

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "https://continuum-block-official.onrender.com";

export async function createUser(newUser: {clerkUserId: string; firstName: string; lastName: string; email: string; userType?: string;}) {
  const response = await axios.post(`${backendUrl}/api/v1/users/create`, newUser, {
    headers: { "x-internal-api-key": process.env.INTERNAL_API_KEY || "" },
  });
  console.log("response", response)
  return response.data;
}