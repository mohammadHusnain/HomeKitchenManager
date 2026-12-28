# Stage 7: what to understand

**Testing means trying to break it.** The tests of the earlier stages asked "does it work?". This stage asked "how could it fail?". That question found ten problems in a product whose tests were all green.

**The best example: six orders instead of one.** The button "Place order" was blocked while the order was on its way. That looked safe. But after the answer, the tracking page still had to be downloaded. On a slow phone that takes a second, and in that second the button was free again. The test makes that download slow on purpose and presses six times. Before the repair it counted six orders.

**First a failing test, then the repair.** A test that was never red proves nothing. Perhaps it does not test what you think.

**Fix the cause, not the place.** The repair is in `useForm.js`, so every form is protected, not only the order form.

**A page can be visible before it works.** The public pages arrive as ready HTML, which is fast. But the script comes later. In between, the browser treats a form in its own old way: it loads the page again and writes all fields into the address. That is why `useIsReady.js` exists.

**Right is not always fair.** If the owner raises a price while a customer is typing the address, the backend saves the new price. That is correct. But the customer saw another total. So the next page compares both and says it. Reading the code found this, not a test.

**A test can be wrong too.** One table said that a normal owner could open the admin pages. The reason was the script: it had logged in as the admin in the same browser a moment before. Always ask which one is wrong, the product or the test.

**Four kinds of "no".**

| Answer | Meaning | Example |
| --- | --- | --- |
| 401 | I do not know who you are | No login |
| 403 | I know you, and you may not | An owner opens an admin page |
| 404 | There is no such thing for you | A dish of another kitchen |
| 409 | It clashes with what is there | The last portion is gone |

Another kitchen's dish gives 404 and not 403. A 403 would tell a stranger that the dish exists.

**The same answer in the same time.** A wrong password and an unknown email get the same sentence. They also take the same time, about 270 ms. Without that, a stopwatch could show who has an account. See `nobody` in `backend/src/services/accounts.js`.

**"Not run" is an honest result.** Firefox and Safari were not tested, because Windows blocked their test versions. Writing "it should work" would be a guess.

## Questions to practice

1. Why did all tests pass although one could order six times?
2. What is the difference between 401 and 403?
3. Why does the contact form wait for its script, but the login form does not?
4. Why do the browser tests switch the limits off, and how do we know that the limits work?
5. Which open issue would you repair first, and why?
