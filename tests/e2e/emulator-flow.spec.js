import { test, expect } from '@playwright/test';

const EMULATOR_ENABLED = String(process.env.VITE_USE_EMULATORS || '').trim() === 'true';

test.describe('Skill Swap — Firebase Emulator End-to-End Flow', () => {
  test.skip(!EMULATOR_ENABLED, 'Requires VITE_USE_EMULATORS=true with running Auth + Firestore emulators');

  test('seeded student can log in, explore Dashboard modals, discover peers, and log out', async ({ page }) => {
    await page.clock.install();
    await page.goto('/login');

    // Sign in with seeded demo account (Ananya Sharma)
    const demoButton = page.getByRole('button', { name: /Ananya Sharma/i });
    await expect(demoButton).toBeVisible();
    await demoButton.click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: /Hey Ananya/i })).toBeVisible();

    // Open Study Planner modal and make a plan
    await page.getByRole('button', { name: /(?:AI )?Study Planner/i }).click();
    await page.getByPlaceholder(/React\.js, Python/i).fill('Python');
    await page.getByRole('button', { name: /Make a plan/i }).click();
    await expect(page.getByText(/Python for Beginners & Data Science/i)).toBeVisible();
    await page.getByRole('button', { name: /Close/i }).first().click();

    // Navigate to Discover and filter
    await page.goto('/discover');
    await expect(page.getByRole('heading', { name: /Find someone to swap with/i })).toBeVisible();

    // Schedule a session straight from a link: someone is already picked, and what you
    // type stays in its box when the page updates itself, as it does every minute
    await page.goto('/sessions?new=1');
    await expect(page.getByRole('button', { name: /^Send to /i })).toBeEnabled();
    const note = page.getByRole('textbox', { name: /Add a note/i });
    await note.click();
    await page.keyboard.type('Bring your ');
    await page.clock.fastForward('01:05');
    await page.waitForTimeout(150);
    await page.keyboard.type('laptop');
    await expect(note).toHaveValue('Bring your laptop');

    // Navigate to Achievements and open Certificate modal
    await page.goto('/achievements');
    await page.getByRole('button', { name: /View certificate/i }).click();
    await expect(page.getByText(/Certificate of Peer Mentorship/i)).toBeVisible();

    // Negative RBAC check: signed-in student cannot access /admin
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test('allow-listed admin signs in through Firebase Auth Emulator and opens Admin Console', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('#admin-email').fill('admin@mountcarmeluniversity.edu.in');
    await page.locator('#admin-password').fill('admin12345');
    await page.getByRole('button', { name: /Sign in as admin/i }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText(/Administrative|Overview|Analytics/i).first()).toBeVisible();

    // Refreshing keeps a signed-in admin on the console
    await page.reload();
    await expect(page.getByText(/Administrative|Overview|Analytics/i).first()).toBeVisible();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test('new student registers, verifies their college email, and reaches Home', async ({ page, request, browser }) => {
    const email = `new.student.${Date.now()}@samplecollege.ac.in`;
    await page.goto('/register');
    await page.locator('#reg-fullName').fill('Test Student');
    await page.locator('#reg-email').fill(email);
    await page.locator('#reg-course').selectOption('B.Com (Regular / Honors)');
    await page.locator('#reg-yearSemester').selectOption('1st Year (Sem 1-2)');
    await page.locator('#reg-password').fill('localtest123');
    await page.locator('#reg-confirmPassword').fill('localtest123');
    await page.getByRole('checkbox', { name: /currently enrolled student/i }).check();
    await page.getByRole('button', { name: /Create student account/i }).click();
    await expect(page).toHaveURL(/\/verify-email/);

    // The link hasn't been opened yet, so the button must not let them in
    const verified = page.getByRole('button', { name: /verified my email/i });
    await verified.click();
    await expect(page.getByText(/isn.t verified yet/i)).toBeVisible();

    // The Auth emulator keeps the email instead of sending it. Open its link, then come back.
    const auth = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
    const sent = await request.get(`http://${auth}/emulator/v1/projects/demo-skill-swap/oobCodes`);
    const mail = (await sent.json()).oobCodes.find((c) => c.email === email && c.requestType === 'VERIFY_EMAIL');
    await request.get(mail.oobLink, { maxRedirects: 0 });
    await verified.click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: /Hey Test/i })).toBeVisible();

    // The profile has what they chose at sign-up, although the link was opened somewhere else
    await page.goto('/profile');
    await expect(page.locator('#course')).toHaveValue('B.Com (Regular / Honors)');
    await expect(page.locator('#year')).toHaveValue('1st Year (Sem 1-2)');

    // Someone who signed up in another browser, so this one doesn't know their course
    const accounts = `http://${auth}/identitytoolkit.googleapis.com/v1`;
    const other = { email: `other.device.${Date.now()}@samplecollege.ac.in`, password: 'localtest123' };
    const made = await request.post(`${accounts}/accounts:signUp?key=demo-api-key`, { data: { ...other, displayName: 'Other Student' } });
    const { localId } = await made.json();
    const owner = { Authorization: 'Bearer owner' };

    const context = await browser.newContext();
    const firstTab = await context.newPage();
    await firstTab.goto('/login');
    await firstTab.locator('#login-email').fill(other.email);
    await firstTab.locator('#login-password').fill(other.password);
    await firstTab.locator('#login-password').press('Enter');
    await expect(firstTab.getByText(/We sent a link to/i)).toBeVisible();

    // The link opens a second tab, which asks for the course and never guesses it
    await request.post(`${accounts}/projects/demo-skill-swap/accounts:update`, { headers: owner, data: { localId, emailVerified: true } });
    const tab = await context.newPage();
    await tab.goto('/verify-email');
    await expect(tab.getByRole('heading', { name: /Finish your profile/i })).toBeVisible();
    await expect(tab.locator('#recovery-fullName')).toHaveValue('Other Student');
    await expect(tab.locator('#recovery-course')).toHaveValue('');
    const continueButton = tab.getByRole('button', { name: /Save and continue/i });
    await continueButton.click();
    await expect(tab).toHaveURL(/\/verify-email/);
    await tab.locator('#recovery-course').selectOption('MCA (Master of Computer Applications)');
    await tab.locator('#recovery-year').selectOption('Postgraduate (PG Sem 1-4)');
    await continueButton.click();
    await expect(tab.getByRole('heading', { name: /Hey Other/i })).toBeVisible();

    // It is really saved, although the first tab hadn't heard yet that the email is verified
    const database = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
    const savedProfile = async () => {
      const profile = await request.get(`http://${database}/v1/projects/demo-skill-swap/databases/(default)/documents/users/${localId}`, { headers: owner });
      return (await profile.json()).fields;
    };
    const fields = await savedProfile();
    expect(fields?.course.stringValue).toBe('MCA (Master of Computer Applications)');
    expect(fields?.year.stringValue).toBe('Postgraduate (PG Sem 1-4)');

    // Opening the second tab didn't sign the first one out
    await expect(firstTab.getByText(/register with your college email first/i)).toBeHidden();

    // Sign out in the first tab and leave it open: the second tab follows, and can sign in again
    await firstTab.goto('/dashboard');
    await firstTab.getByRole('button', { name: /account menu/i }).click();
    await firstTab.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(tab).toHaveURL(/\/login$/);
    const signInForThisTab = async (here, account) => {
      await here.locator('#login-email').fill(account.email);
      await here.locator('#login-password').fill(account.password);
      await here.getByRole('checkbox', { name: 'Keep me signed in' }).uncheck();
      await here.getByRole('button', { name: 'Sign in', exact: true }).click();
    };
    await signInForThisTab(tab, other);
    await expect(tab.getByRole('heading', { name: /Hey Other/i })).toBeVisible();

    // Now someone else signs in to the first tab. Each tab still saves as its own student
    await signInForThisTab(firstTab, { email, password: 'localtest123' });
    await expect(firstTab.getByRole('heading', { name: /Hey Test/i })).toBeVisible();
    await tab.goto('/profile');
    await tab.locator('#headline').fill('Saved from the second tab');
    await tab.getByRole('button', { name: 'Save changes' }).click();
    await expect.poll(async () => (await savedProfile()).headline?.stringValue).toBe('Saved from the second tab');
    await context.close();
  });
});
