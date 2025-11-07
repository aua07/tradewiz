describe('Trade Analysis Flow', () => {
  beforeEach(() => {
    cy.login('test@example.com', 'TestPassword123!');
    cy.visit('/analysis');
  });

  it('should allow creating new analysis', () => {
    // Start new analysis
    cy.getByTestId('new-analysis-button').click();

    // Fill analysis parameters
    cy.getByTestId('hs-code-input').type('850650');
    cy.getByTestId('country-select').click();
    cy.getByTestId('country-option-US').click();
    cy.getByTestId('date-range-start').type('2024-01');
    cy.getByTestId('date-range-end').type('2024-12');
    cy.getByTestId('start-analysis-button').click();

    // Wait for analysis completion
    cy.getByTestId('analysis-progress')
      .should('be.visible')
      .should('contain', '100%');

    // Verify results
    cy.getByTestId('analysis-results')
      .should('be.visible')
      .within(() => {
        cy.getByTestId('price-analysis').should('exist');
        cy.getByTestId('quantity-analysis').should('exist');
        cy.getByTestId('trend-chart').should('exist');
      });
  });

  it('should work offline', () => {
    // Start analysis while online
    cy.getByTestId('new-analysis-button').click();
    cy.getByTestId('hs-code-input').type('850650');
    cy.getByTestId('start-analysis-button').click();

    // Go offline
    cy.window().then((win) => {
      cy.stub(win.navigator, 'onLine').value(false);
      win.dispatchEvent(new Event('offline'));
    });

    // Verify offline indicator
    cy.getByTestId('offline-indicator').should('be.visible');

    // Verify cached data is accessible
    cy.getByTestId('analysis-results').should('be.visible');
    cy.getByTestId('cached-indicator').should('be.visible');

    // Go back online
    cy.window().then((win) => {
      cy.stub(win.navigator, 'onLine').value(true);
      win.dispatchEvent(new Event('online'));
    });

    // Verify sync
    cy.getByTestId('sync-indicator')
      .should('be.visible')
      .should('contain', 'Synced');
  });

  it('should support data export', () => {
    // Create analysis first
    cy.getByTestId('new-analysis-button').click();
    cy.getByTestId('hs-code-input').type('850650');
    cy.getByTestId('start-analysis-button').click();
    cy.getByTestId('analysis-progress').should('contain', '100%');

    // Test different export formats
    cy.getByTestId('export-dropdown').click();
    
    // CSV Export
    cy.getByTestId('export-csv').click();
    cy.readFile('cypress/downloads/analysis-export.csv').should('exist');

    // Excel Export
    cy.getByTestId('export-excel').click();
    cy.readFile('cypress/downloads/analysis-export.xlsx').should('exist');

    // PDF Export
    cy.getByTestId('export-pdf').click();
    cy.readFile('cypress/downloads/analysis-report.pdf').should('exist');
  });
});