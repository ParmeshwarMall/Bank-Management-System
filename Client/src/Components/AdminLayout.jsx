import Shell from "./Shell";
import { adminGroups } from "./adminNav";

// Shell shared by every admin page.
export default function AdminLayout(props) {
  return (
    <Shell
      {...props}
      groups={adminGroups}
      homePath="/admdashboard"
      logoutPath="/admin/logout"
      label="Admin"
    />
  );
}
