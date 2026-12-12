const LINES = [
  'The mailbox is empty. Even the spiders have moved out.',
  'Nothing but a catalog for a store that closed in 1998.',
  'A flyer: "You may already be a winner!" You are not.',
  'Just a lonely coupon for gutter cleaning.',
  'Mail is for people with friends. Pam has Murray. He does not do mail.',
  'A postcard from Destin! ...Oh wait, that is just a really nice leaf.',
  'The mail carrier waved. You waved back. That is the whole delivery.',
  'Empty. Perhaps the presents are the real mail.',
  'You peek inside. A moth peeks back.',
  'A bill! Just kidding. It is a coupon. For pizza. Hooray.',
  'The flag is up, but nobody is home. Typical.',
];

/** Mailbox dialogue: "No mail today." first, then the clever lines in rotation. */
export class Mailbox {
  private n = -1;
  nextLine(): string {
    this.n++;
    return this.n === 0 ? 'No mail today.' : LINES[(this.n - 1) % LINES.length];
  }
}
