# Week 11 Practice: Pages, Pictures and API Docs — Answers

## 1. Why do `findMany` and `count` run in one transaction? What could go wrong if they did not?

Running `findMany` and `count` inside one `$transaction` ensures both queries see a consistent snapshot of the database at the same moment. Without a transaction, another client could insert or delete an event between the two queries, so `total` and `items` would disagree (for example, showing a page count that does not match the returned items, or missing/empty pages).

## 2. A client sends `sort=passwordHash`. What would happen without the `@IsIn` check?

Without `@IsIn(SORT_FIELDS)`, the client could pass any arbitrary field name into Prisma's `orderBy` clause. Depending on the model and field, this would either cause a 500 Internal Server Error because the field does not exist on `Event`, or allow probing/sorting by internal or sensitive fields that should not be exposed.

## 3. Name three ways to tell a file's type: the file name, the Content-Type header, the first bytes. Which can the client fake, and which does our API trust?

The client can easily fake both the file name (e.g., renaming a text file to `photo.png`) and the `Content-Type` header in the multipart request. Our API trusts the first bytes (magic bytes) of the file, which `ParseFilePipeBuilder`'s `addFileTypeValidator` inspects against `/^image\/(png|jpeg|webp)$/`.

## 4. Why does the request logger not log request bodies or the Authorization header?

Request bodies can contain sensitive user data such as plaintext passwords during login or registration, and the `Authorization` header carries bearer JWTs that grant account access. Logging either would leak secrets and credentials into log files or monitoring systems, creating a security risk.

## 5. The search box waits 300 ms before it asks the server, and the store ignores out-of-date answers. Describe the bug each one prevents.

Debouncing the search box by 300 ms prevents sending a flood of unnecessary HTTP requests for every single keystroke while the user is still typing. Ignoring out-of-date answers in the store (`latest`) prevents a race condition where a slow response from an earlier query (e.g., `"la"`) arrives after a faster response from a newer query (e.g., `"lab"`) and overwrites the UI with stale results.
