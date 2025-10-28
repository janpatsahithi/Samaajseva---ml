// src/pages/DonorDashboard.jsx
import React, { useState } from 'react'; // Added useState for local filter state
import { useAuth } from '../context/AuthContext.jsx'; 
import { useNeeds } from '../context/NeedsContext.jsx'; 

// --- Helper Functions to Map Urgency to Display Text and CSS Class ---
// Note: These functions should ideally be placed in a shared utility file, 
// but we'll include them here for self-containment, matching RequestTable logic.

const getPriorityStatus = (urgency) => {
    if (urgency === 'HIGH') return 'HIGH PRIORITY';
    if (urgency === 'MEDIUM') return 'MEDIUM PRIORITY';
    if (urgency === 'LOW') return 'LOW PRIORITY';
    if (urgency === 'MANUAL') return 'MANUAL ENTRY';
    return 'MEDIUM PRIORITY';
}

const getPriorityClass = (urgency) => {
    const urgencyLower = urgency ? urgency.toLowerCase() : 'medium'; 
    if (urgencyLower === 'high') {
        return 'high';
    }
    if (urgencyLower === 'medium' || urgencyLower === 'manual' || urgencyLower === 'unscored') {
        return 'medium';
    }
    if (urgencyLower === 'low') {
        return 'low';
    }
    return 'medium';
}
// ------------------------------------------------------------------


const DonorDashboard = () => {
  const { user: currentUser } = useAuth(); // Get the logged-in Donor's info
  const { needs, commitments, commitToNeed } = useNeeds(); // Get needs, commitments, and the commit function
  const [selectedDomain, setSelectedDomain] = useState('All Domains'); // State for domain filter

  // Get the current user's committed needs (array of IDs)
  const donorCommittedIds = commitments[currentUser?.id] || [];
  
  // Filter for requests that are not yet fulfilled AND have an urgency score
  let openRequests = needs.filter(n => 
      n.status !== 'fulfilled' && 
      (n.urgency === 'HIGH' || n.urgency === 'MEDIUM' || n.urgency === 'LOW')
  );

  // Apply Domain Filter
  if (selectedDomain !== 'All Domains') {
    openRequests = openRequests.filter(n => n.category === selectedDomain);
  }

  // Sort requests by Urgency (HIGH > MEDIUM > LOW)
  const urgencyOrder = { 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
  openRequests.sort((a, b) => (urgencyOrder[b.urgency] || 0) - (urgencyOrder[a.urgency] || 0));

  // Prepare table data structure
  const tableData = openRequests.map(n => ({
      id: n.id,
      description: n.title,
      // CRITICAL CHANGE: Use the ML predicted urgency directly
      urgency: n.urgency, 
      date: new Date(parseInt(n.id)).toLocaleDateString('en-US'),
      isCommitted: donorCommittedIds.includes(n.id), // Check if current donor has applied
      confidence: n.confidence || 0,
  }));
  
  const highPriorityCount = openRequests.filter(n => n.urgency === 'HIGH').length;
  
  // Handler for the Apply button
  const handleApply = (needId) => {
      if (currentUser?.role !== 'Donor') {
          alert("Please log in as a Donor to commit to a request.");
          return;
      }
      
      // Call the context function to record the commitment and update the need
      commitToNeed(needId, currentUser.id, 1);
  };
  
  // Get unique domains for the filter dropdown
  const uniqueDomains = Array.from(new Set(needs.map(n => n.category))).filter(Boolean);


  return (
    <div className="container">
      <div className="dashboard-header-row" style={{marginBottom: '15px'}}>
        <div className="dashboard-header">
            <h1 className="dashboard-title">Donor Dashboard</h1>
            <p className="dashboard-subtitle">Discover **ML-prioritized** NGO requests</p>
        </div>
      </div>

      <div className="stats-grid mb-4">
        <div className="stat-card">
            <h3>{openRequests.length}</h3>
            <small className="stat-title">Available Requests</small>
        </div>
        <div className="stat-card">
            <h3>{donorCommittedIds.length}</h3>
            <small className="stat-title">Your Commitments</small>
        </div>
        <div className="stat-card">
            <h3 style={{color: '#D32F2F'}}>{highPriorityCount}</h3> 
            <small className="stat-title">High Urgency</small>
        </div>
      </div>
      
      <div className="requests-section">
        <h2 className="section-title">Open NGO Requests</h2>
        <div className="requests-controls" style={{marginTop: '10px', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px'}}>
            <small style={{color: '#555'}}>Filter by domain:</small>
            <select 
                className="secondary-button" 
                style={{padding: '8px 12px'}}
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
            >
                <option value="All Domains">All Domains</option>
                {uniqueDomains.map(domain => (
                    <option key={domain} value={domain}>{domain}</option>
                ))}
            </select>
        </div>

        <div className="table-container">
          <table className="request-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>ML Prediction</th> {/* Changed from Status to clearly reflect source */}
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {tableData.map((item) => (
                <tr key={item.id}>
                  <td>{item.description}</td>
                  <td>
                      <span 
                          className={`priority-tag ${getPriorityClass(item.urgency)}`}
                          title={`Confidence: ${item.confidence ? (item.confidence * 100).toFixed(2) + '%' : 'N/A'}`}
                      >
                          {getPriorityStatus(item.urgency)}
                      </span>
                  </td>
                  <td>{item.date}</td>
                  <td>
                      <button 
                          className="primary-button small"
                          onClick={() => handleApply(item.id)}
                          disabled={item.isCommitted} // Disable if already committed
                          style={{padding: '8px 15px'}}
                      >
                          {item.isCommitted ? 'Committed' : 'Commit'}
                      </button>
                  </td>
                </tr>
              ))}
              {tableData.length === 0 && (
                  <tr><td colSpan="4" style={{textAlign: 'center'}}>No open requests currently available matching the filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
};

export default DonorDashboard;