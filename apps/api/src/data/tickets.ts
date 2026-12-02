export const sampleTickets = [
  { title: "VPN drops every 10 minutes", description: "GlobalProtect disconnects on Wi-Fi roughly every 10 minutes since the last update. Working from home in Melbourne.", status: "OPEN" },
  { title: "Locked out of Azure AD after password reset", description: "Reset my password this morning and now MFA prompts loop and I cannot sign in to Outlook or Teams.", status: "OPEN" },
  { title: "Cannot access production S3 bucket", description: "Getting AccessDenied on the analytics-prod bucket. I was added to the data-eng group yesterday.", status: "IN_PROGRESS" },
  { title: "SAP login fails with error 'user locked'", description: "SAP GUI says my user is locked after three attempts. Need to run month-end reports today.", status: "OPEN" },
  { title: "Entire Docklands office has no network", description: "No one on level 4 can reach the internet or internal apps. Switch lights look normal.", status: "OPEN" },
  { title: "Docklands level 4 wifi down", description: "Wi-Fi shows connected but no internet for the whole floor since 9:05am.", status: "OPEN" },
  { title: "Laptop battery swelling", description: "My ThinkPad trackpad is lifting and the case is bulging. I have stopped using it.", status: "OPEN" },
  { title: "Need GCP viewer role for billing project", description: "Finance analyst needs read-only access to the billing-reports GCP project for quarterly review.", status: "OPEN" },
  { title: "Second monitor not detected on dock", description: "USB-C dock worked yesterday, now the second monitor shows no signal.", status: "RESOLVED" },
  { title: "Teams calls choppy on office network", description: "Audio cuts out in Teams calls on the corporate Wi-Fi but fine on mobile hotspot.", status: "OPEN" },
  { title: "Azure DevOps pipeline cannot reach Key Vault", description: "Deployment pipeline fails with 403 from Key Vault after service principal rotation.", status: "IN_PROGRESS" },
  { title: "Printer on level 2 offline", description: "Queue shows 'offline' for PRN-L2-03 and print jobs are stuck.", status: "RESOLVED" },
] as const;
