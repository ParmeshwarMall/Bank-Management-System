import AccountForm from "./AccountForm";

export default function UserAccOpenForm(props) {
  return <AccountForm api={props.api} mode="public" />;
}
