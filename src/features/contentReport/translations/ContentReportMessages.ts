export type ContentReportMessages = {
  /** The menu item or button that opens the dialog. */
  report: string;
  title: string;
  intro: string;
  /** The optional text: what the content alone doesn't tell, such as "this is my photo". */
  details: string;
  /** Asked only where the account has no confirmed address to answer at. */
  email: string;
  send: string;
  sent: string;
  tooMany: string;
};
