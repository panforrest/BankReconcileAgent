(function() {
    // DOM elements
    const uploadForm = document.getElementById('uploadForm');
    const fileInput = document.getElementById('fileInput');
    const browseBtn = document.getElementById('browseBtn');
    const dropzone = document.getElementById('dropzone');
    const selectedFiles = document.getElementById('selectedFiles');
    const fileList = document.getElementById('fileList');
    const processBtn = document.getElementById('processBtn');
    const statusSection = document.getElementById('statusSection');
    const resultsSection = document.getElementById('resultsSection');
    const errorSection = document.getElementById('errorSection');
    const retryBtn = document.getElementById('retryBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const transactionTableBody = document.getElementById('transactionTableBody');

    let uploadedFiles = [];
    let currentResults = null;
    let currentFilter = 'all';

    // File upload event listeners
    browseBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', handleFileSelection);

    // Drag and drop functionality
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('border-primary', 'bg-blue-50');
    });

    dropzone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dropzone.classList.remove('border-primary', 'bg-blue-50');
    });

    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('border-primary', 'bg-blue-50');
        const files = Array.from(e.dataTransfer.files);
        processFiles(files);
    });

    // Filter buttons
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            setActiveFilter(filter);
            filterTransactions(filter);
        });
    });

    // Download button
    downloadBtn.addEventListener('click', downloadCSV);

    // Retry button
    retryBtn.addEventListener('click', retryUpload);

    function handleFileSelection(e) {
        const files = Array.from(e.target.files);
        processFiles(files);
    }

    function processFiles(files) {
        uploadedFiles = files.filter(file => file.type === 'text/csv' || file.name.endsWith('.csv'));
        
        if (uploadedFiles.length === 0) {
            showError('Please select valid CSV files.');
            return;
        }

        displaySelectedFiles();
        processBtn.disabled = false;
    }

    function displaySelectedFiles() {
        if (uploadedFiles.length > 0) {
            selectedFiles.classList.remove('hidden');
            fileList.innerHTML = uploadedFiles.map((file, index) => `
                <div class="flex items-center justify-between bg-slate-50 rounded-lg p-3">
                    <div class="flex items-center">
                        <i class="fas fa-file-csv text-green-600 mr-3"></i>
                        <div>
                            <p class="font-medium text-slate-900">${file.name}</p>
                            <p class="text-sm text-slate-500">${(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                    </div>
                    <button type="button" class="text-slate-400 hover:text-red-500 transition-colors duration-200" onclick="removeFile(${index})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `).join('');
        } else {
            selectedFiles.classList.add('hidden');
        }
    }

    window.removeFile = function(index) {
        uploadedFiles.splice(index, 1);
        displaySelectedFiles();
        if (uploadedFiles.length === 0) {
            processBtn.disabled = true;
        }
    };

    // Form submission
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (uploadedFiles.length === 0) {
            showError('Please select CSV files to upload.');
            return;
        }

        showProcessing();

        try {
            const formData = new FormData();
            uploadedFiles.forEach(file => {
                formData.append('csvFiles', file);
            });

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Upload failed');
            }

            const result = await response.json();
            currentResults = result;
            showResults(result);

        } catch (error) {
            console.error('Error processing files:', error);
            showError(error.message || 'An error occurred while processing your files. Please try again.');
        }
    });

    function showProcessing() {
        statusSection.classList.remove('hidden');
        resultsSection.classList.add('hidden');
        errorSection.classList.add('hidden');
        
        // Update status message
        document.getElementById('statusMessage').textContent = 'Our AI is parsing and standardizing your data...';
    }

    function showResults(data) {
        statusSection.classList.add('hidden');
        resultsSection.classList.remove('hidden');
        errorSection.classList.add('hidden');
        
        // Update summary cards
        document.getElementById('totalTransactions').textContent = data.summary.totalTransactions;
        document.getElementById('matchedTransactions').textContent = data.summary.matchedTransactions;
        document.getElementById('unmatchedTransactions').textContent = data.summary.unmatchedTransactions;
        document.getElementById('bankCount').textContent = data.summary.bankCount;
        
        // Populate transaction table
        populateTransactionTable(data.transactions);
    }

    function populateTransactionTable(transactions) {
        const filteredTransactions = filterTransactionsByType(transactions, currentFilter);
        
        transactionTableBody.innerHTML = filteredTransactions.map(transaction => {
            const statusBadge = transaction.isMatched 
                ? '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"><i class="fas fa-check-circle mr-1"></i>Matched</span>'
                : '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800"><i class="fas fa-exclamation-triangle mr-1"></i>Unmatched</span>';
            
            const amountClass = transaction.amount.startsWith('+') ? 'text-green-600' : 'text-red-600';
            
            return `
                <tr class="hover:bg-slate-50 transition-colors duration-200">
                    <td class="px-6 py-4 whitespace-nowrap">${statusBadge}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-900">${transaction.transactionDate}</td>
                    <td class="px-6 py-4 text-sm text-slate-900">${transaction.description}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <span class="${amountClass}">${transaction.amount}</span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-500">${transaction.bank}</td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-500">${transaction.matchGroup || '-'}</td>
                </tr>
            `;
        }).join('');
    }

    function filterTransactionsByType(transactions, filter) {
        switch (filter) {
            case 'matched':
                return transactions.filter(t => t.isMatched);
            case 'unmatched':
                return transactions.filter(t => !t.isMatched);
            default:
                return transactions;
        }
    }

    function setActiveFilter(filter) {
        filterBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.filter === filter) {
                btn.classList.add('active');
            }
        });
        currentFilter = filter;
    }

    function filterTransactions(filter) {
        if (currentResults) {
            populateTransactionTable(currentResults.transactions);
        }
    }

    async function downloadCSV() {
        if (!currentResults) return;
        
        try {
            const response = await fetch(`/api/download/${currentResults.sessionId}`);
            if (!response.ok) throw new Error('Download failed');
            
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'reconciled_transactions.csv';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Download error:', error);
            showError('Could not download the CSV file.');
        }
    }

    function showError(message) {
        statusSection.classList.add('hidden');
        resultsSection.classList.add('hidden');
        errorSection.classList.remove('hidden');
        document.getElementById('errorMessage').textContent = message;
    }

    function retryUpload() {
        errorSection.classList.add('hidden');
        uploadedFiles = [];
        currentResults = null;
        selectedFiles.classList.add('hidden');
        processBtn.disabled = true;
        fileInput.value = '';
        setActiveFilter('all');
    }
})();
