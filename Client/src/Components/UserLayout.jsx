import Shell from "./Shell";
import { userGroups } from "./userNav";

// Shell shared by every customer page.
export default function UserLayout(props) {
  return (
    <Shell
      {...props}
      groups={userGroups}
      homePath="/userdashboard"
      logoutPath="/user/logout"
      label="Customer"
    />
  );
}
