describe('Authentication Flow', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should allow users to sign up', () => {
    cy.getByTestId('signup-link').click();
    cy.url().should('include', '/signup');

    // Fill sign up form
    cy.getByTestId('email-input').type('test@example.com');
    cy.getByTestId('password-input').type('TestPassword123!');
    cy.getByTestId('confirm-password-input').type('TestPassword123!');
    cy.getByTestId('signup-button').click();

    // Verify successful signup
    cy.url().should('include', '/dashboard');
    cy.getByTestId('user-profile').should('exist');
  });

  it('should allow users to log in', () => {
    cy.getByTestId('login-link').click();
    cy.url().should('include', '/login');

    // Fill login form
    cy.getByTestId('email-input').type('test@example.com');
    cy.getByTestId('password-input').type('TestPassword123!');
    cy.getByTestId('login-button').click();

    // Verify successful login
    cy.url().should('include', '/dashboard');
    cy.getByTestId('user-profile').should('exist');
  });

  it('should show error messages for invalid login attempts', () => {
    cy.getByTestId('login-link').click();

    // Try invalid credentials
    cy.getByTestId('email-input').type('invalid@example.com');
    cy.getByTestId('password-input').type('WrongPassword123!');
    cy.getByTestId('login-button').click();

    // Verify error message
    cy.getByTestId('error-message')
      .should('be.visible')
      .and('contain', 'Invalid credentials');
  });

  it('should allow password reset request', () => {
    cy.getByTestId('login-link').click();
    cy.getByTestId('forgot-password-link').click();

    // Submit reset request
    cy.getByTestId('email-input').type('test@example.com');
    cy.getByTestId('reset-button').click();

    // Verify success message
    cy.getByTestId('success-message')
      .should('be.visible')
      .and('contain', 'reset instructions');
  });
});