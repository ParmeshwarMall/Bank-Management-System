import AccountForm from "./AccountForm";

export default function AccOpenForm(props) {
  return <AccountForm api={props.api} mode="admin" />;
}
