Create a library-fetch connector for this source of books:
<name and address of the source>

1. Read these files of https://github.com/altasystem-ai/alta first:
   - modules/library-tools/docs/CONNECTORS.md (the reference: follow
     it)
   - examples/library-connector/ (a complete connector and its offline
     test)

2. Before any code, check the source and tell me what you found, with
   the pages you read:
   - who runs it, and what gives it the right to distribute its books
     (public domain, open licences, an agreement with the publishers);
   - its documented API or feed (OPDS, JSON, OAI-PMH), its terms of
     use, its robots.txt and its rate limits.
   Stop there, write no code and tell me why if one of these is true:
   - it is a pirate library, a mirror of one, or nothing shows its
     right to distribute the books;
   - it has no documented API or feed, or its terms refuse this use;
   - it would take getting around a sign-in, a paywall, a captcha, a
     block or a DRM.
   Do not look for another way in, and do not replace the source
   without asking me.

3. Write the connector in my private connectors folder
   ($ALTA_LIBRARY_CHANNELS_DIR, by default
   ~/.config/alta/library-channels.d). Start from
   `library-fetch new-connector <name>`.
   - Give the licence of each book as the source states it. When it
     cannot be read, or is not an open one, return the book with
     downloadable=False and a note.
   - available() makes no network call. fetch() writes one file,
     inside dest.
   - Refer to a key by the name of an environment variable or a
     Keychain item. Never write its value in a file, and never print
     it. If one is needed, tell me its name: I set it myself.
   - Buy nothing: no purchase(), no order, no account opened in my
     name.
   - Few requests: one search at a time, a small number of books, and
     no retry when the source answers 429 or 503. If it stays
     unavailable, do not wait for it: report the test as not done.

4. Test it, and fix what fails:
   - an offline test, with the network replaced by recorded answers: a
     book found, a book with no open licence, nothing found;
   - library-fetch contract <file>
   - library-fetch contract <file> --live --query "<title and author
     the source has>" --fetch
   A check is never removed or weakened to make it pass.

5. End with: the file, the source's right to distribute and its terms
   (with links), the end of what each test printed, and what you did
   not try. Do not turn the connector on in my config and do not open
   a pull request: I do it after reading the code.
