import React, { useState, useEffect, useCallback } from 'react';
import './App.css'; 

const API_URL = 'http://localhost:5000/api';

const Card = ({ children, className = '' }) => (
  <div className={`card ${className}`}>
    {children}
  </div>
);

const Button = ({ onClick, children, className = '', disabled = false }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`button ${className}`}
  >
    {children}
  </button>
);

const Input = ({ type = 'text', value, onChange, placeholder, className = '' }) => (
  <input
    type={type}
    value={value}
    onChange={onChange}
    placeholder={placeholder}
    className={`input ${className}`}
  />
);

const Spinner = () => (
    <div className="spinner-container">
        <div className="spinner"></div>
    </div>
);




function App() {
  const [budgets, setBudgets] = useState([]);
  const [selectedBudget, setSelectedBudget] = useState(null);
  const [prediction, setPrediction] = useState('');

  const [newBudgetName, setNewBudgetName] = useState('');
  const [newBudgetAmount, setNewBudgetAmount] = useState('');
  const [newExpenseName, setNewExpenseName] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- API Call Functions ---

  const fetchBudgets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_URL}/budgets`);
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      setBudgets(data);
    } catch (err) {
      setError('Failed to fetch budgets. Make sure the backend server is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPrediction = useCallback(async (budgetId) => {
    if (!budgetId) return;
    try {
      setPrediction('Calculating...');
      const response = await fetch(`${API_URL}/budgets/${budgetId}/prediction`);
      if (!response.ok) throw new Error('Could not fetch prediction');
      const data = await response.json();
      setPrediction(data.message);
    } catch (err) {
      setPrediction('Could not get prediction.');
      console.error(err);
    }
  }, []);


  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  // --- Event Handlers ---

  const handleSelectBudget = (budget) => {
    setSelectedBudget(budget);
    fetchPrediction(budget._id);
  };

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    if (!newBudgetAmount) return;
    try {
      const response = await fetch(`${API_URL}/budgets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newBudgetName, budget: parseFloat(newBudgetAmount) }),
      });
      if (!response.ok) throw new Error('Failed to create budget');
      await response.json();
      setNewBudgetName('');
      setNewBudgetAmount('');
      fetchBudgets();
    } catch (err) {
      setError('Failed to create budget.');
      console.error(err);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!newExpenseName || !newExpenseAmount || !selectedBudget) return;
    try {
      const response = await fetch(`${API_URL}/budgets/${selectedBudget._id}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newExpenseName, amount: parseFloat(newExpenseAmount) }),
      });
      if (!response.ok) throw new Error('Failed to add expense');
      const updatedBudget = await response.json();
      setSelectedBudget(updatedBudget);
      setBudgets(budgets.map(b => b._id === updatedBudget._id ? updatedBudget : b));
      setNewExpenseName('');
      setNewExpenseAmount('');
      fetchPrediction(selectedBudget._id);
    } catch (err) {
      setError('Failed to add expense.');
      console.error(err);
    }
  };
  
  const totalExpenses = selectedBudget ? selectedBudget.expenses.reduce((sum, exp) => sum + exp.amount, 0) : 0;
  const remainingBudget = selectedBudget ? selectedBudget.budget - totalExpenses : 0;

  return (
    <div className="app">
      <header className="app-header">
        <div className="container">
          <h1>Prototype Budget App</h1>
          <p>Track expenses and predict your spending.</p>
        </div>
      </header>

      <main className="container">
        {error && <div className="error-message">{error}</div>}
        
        <div className="main-grid">
          
          <div className="grid-col-1">
            <Card>
              <h2 className="card-title">My Budgets</h2>
              {loading ? <Spinner /> : (
                <ul className="budget-list">
                  {budgets.map(budget => (
                    <li key={budget._id} 
                        onClick={() => handleSelectBudget(budget)}
                        className={`budget-item ${selectedBudget?._id === budget._id ? 'selected' : ''}`}>
                      <span>{budget.name}</span> - ${budget.budget.toLocaleString()}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <h2 className="card-title">Create New Budget</h2>
              <form onSubmit={handleCreateBudget} className="form">
                <Input value={newBudgetName} onChange={(e) => setNewBudgetName(e.target.value)} placeholder="e.g., Monthly Groceries" />
                <Input type="number" value={newBudgetAmount} onChange={(e) => setNewBudgetAmount(e.target.value)} placeholder="e.g., 500" />
                <Button type="submit">Create Budget</Button>
              </form>
            </Card>
          </div>

          <div className="grid-col-2">
            {selectedBudget ? (
              <Card>
                <div className="details-header">
                    <div>
                        <h2 className="budget-title">{selectedBudget.name}</h2>
                        <p className="budget-subtitle">Total Budget: ${selectedBudget.budget.toLocaleString()}</p>
                    </div>
                    <Button onClick={() => setSelectedBudget(null)}>Close</Button>
                </div>
                
                <div className="summary-grid">
                    <div className="summary-card spent">
                        <p>Spent</p>
                        <span>${totalExpenses.toLocaleString()}</span>
                    </div>
                    <div className="summary-card remaining">
                        <p>Remaining</p>
                        <span>${remainingBudget.toLocaleString()}</span>
                    </div>
                </div>

                <div className="prediction-box">
                  <p>Spending Prediction</p>
                  <span>{prediction}</span>
                </div>

                <div>
                    <h3>Add Expense</h3>
                     <form onSubmit={handleAddExpense} className="expense-form">
                        <Input value={newExpenseName} onChange={(e) => setNewExpenseName(e.target.value)} placeholder="Expense Name" />
                        <Input type="number" value={newExpenseAmount} onChange={(e) => setNewExpenseAmount(e.target.value)} placeholder="Amount" />
                        <Button type="submit">Add</Button>
                    </form>
                </div>

                <div className="expenses-section">
                  <h3>Expenses</h3>
                  <ul className="expenses-list">
                    {selectedBudget.expenses.length > 0 ? selectedBudget.expenses.slice().reverse().map(expense => (
                      <li key={expense._id} className="expense-item">
                        <div>
                            <p className="expense-name">{expense.name}</p>
                            <p className="expense-date">{new Date(expense.date).toLocaleDateString()}</p>
                        </div>
                        <p className="expense-amount">${expense.amount.toLocaleString()}</p>
                      </li>
                    )) : <p>No expenses added yet.</p>}
                  </ul>
                </div>
              </Card>
            ) : (
              <Card>
                  <div className="placeholder-card">
                      <h2>Select a budget</h2>
                      <p>Choose a budget from the list on the left to see its details and add expenses.</p>
                  </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

