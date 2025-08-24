import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Upload, 
  FileText, 
  BarChart3, 
  CheckCircle, 
  AlertTriangle, 
  Building, 
  Download,
  X,
  Loader2,
  RefreshCw
} from "lucide-react";

interface ReconciliationResult {
  summary: {
    totalTransactions: number;
    matchedTransactions: number;
    unmatchedTransactions: number;
    bankCount: number;
  };
  transactions: Array<{
    id: string;
    transactionDate: string;
    description: string;
    amount: string;
    bank: string;
    matchGroup: string | null;
    isMatched: boolean;
  }>;
  sessionId: string;
}

export default function Home() {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ReconciliationResult | null>(null);
  const [filter, setFilter] = useState<'all' | 'matched' | 'unmatched'>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('csvFiles', file);
      });

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Upload failed');
      }

      return response.json();
    },
    onSuccess: (data: ReconciliationResult) => {
      setResults(data);
      toast({
        title: "Processing Complete",
        description: `Successfully processed ${data.summary.totalTransactions} transactions from ${data.summary.bankCount} banks.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Processing Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (files: File[]) => {
    const csvFiles = files.filter(file => 
      file.type === 'text/csv' || file.name.endsWith('.csv')
    );
    
    if (csvFiles.length === 0) {
      toast({
        title: "Invalid Files",
        description: "Please select CSV files only.",
        variant: "destructive",
      });
      return;
    }

    setSelectedFiles(csvFiles);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    handleFileSelect(files);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      handleFileSelect(files);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const processFiles = () => {
    if (selectedFiles.length === 0) {
      toast({
        title: "No Files Selected",
        description: "Please select CSV files to process.",
        variant: "destructive",
      });
      return;
    }
    uploadMutation.mutate(selectedFiles);
  };

  const downloadCSV = async () => {
    if (!results) return;
    
    try {
      const response = await fetch(`/api/download/${results.sessionId}`);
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
      toast({
        title: "Download Failed",
        description: "Could not download the CSV file.",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setSelectedFiles([]);
    setResults(null);
    setFilter('all');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const filteredTransactions = results?.transactions.filter(transaction => {
    if (filter === 'matched') return transaction.isMatched;
    if (filter === 'unmatched') return !transaction.isMatched;
    return true;
  }) || [];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <BarChart3 className="text-primary text-2xl mr-3" />
              <h1 className="text-2xl font-bold text-slate-900">Bank Statement Reconciliation</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-slate-600">Powered by AI</span>
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload Section */}
        <Card className="mb-8" data-testid="upload-section">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-900 mb-4">Upload Bank Statements</h2>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                Upload multiple CSV files from different banks. Our AI will automatically parse, standardize, and reconcile your transactions.
              </p>
            </div>

            {/* File Upload */}
            <div className="space-y-6">
              <div 
                className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-primary transition-colors duration-200"
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                data-testid="dropzone"
              >
                <div className="space-y-4">
                  <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                    <Upload className="text-primary text-2xl" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">Drop your CSV files here</h3>
                    <p className="text-slate-600 mb-4">or click to browse and select multiple files</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept=".csv"
                      className="hidden"
                      onChange={handleFileInputChange}
                      data-testid="file-input"
                    />
                    <Button 
                      onClick={() => fileInputRef.current?.click()}
                      data-testid="browse-button"
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Browse Files
                    </Button>
                  </div>
                  <p className="text-sm text-slate-500">Supports CSV files from Chase, Citi, Wells Fargo, and other major banks</p>
                </div>
              </div>

              {/* Selected Files */}
              {selectedFiles.length > 0 && (
                <div data-testid="selected-files">
                  <h4 className="font-semibold text-slate-900 mb-3">Selected Files</h4>
                  <div className="space-y-2">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-slate-50 rounded-lg p-3">
                        <div className="flex items-center">
                          <FileText className="text-green-600 mr-3 h-5 w-5" />
                          <div>
                            <p className="font-medium text-slate-900">{file.name}</p>
                            <p className="text-sm text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(index)}
                          data-testid={`remove-file-${index}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-center space-x-4">
                <Button 
                  onClick={processFiles}
                  disabled={selectedFiles.length === 0 || uploadMutation.isPending}
                  className="bg-success hover:bg-emerald-700"
                  data-testid="process-button"
                >
                  {uploadMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <BarChart3 className="mr-2 h-4 w-4" />
                  )}
                  {uploadMutation.isPending ? 'Processing...' : 'Process & Reconcile'}
                </Button>
                
                {(selectedFiles.length > 0 || results) && (
                  <Button variant="outline" onClick={resetForm} data-testid="reset-button">
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Processing Status */}
        {uploadMutation.isPending && (
          <Card className="mb-8" data-testid="status-section">
            <CardContent className="p-8">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                  <Loader2 className="h-8 w-8 border-b-2 border-primary animate-spin" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Processing Bank Statements</h3>
                <p className="text-slate-600 mb-6">Our AI is parsing and standardizing your data...</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Results Section */}
        {results && (
          <div className="space-y-8" data-testid="results-section">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                      <FileText className="text-primary text-xl" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-600">Total Transactions</p>
                      <p className="text-2xl font-bold text-slate-900" data-testid="total-transactions">
                        {results.summary.totalTransactions}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
                      <CheckCircle className="text-success text-xl" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-600">Matched</p>
                      <p className="text-2xl font-bold text-success" data-testid="matched-transactions">
                        {results.summary.matchedTransactions}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mr-4">
                      <AlertTriangle className="text-yellow-600 text-xl" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-600">Unmatched</p>
                      <p className="text-2xl font-bold text-yellow-600" data-testid="unmatched-transactions">
                        {results.summary.unmatchedTransactions}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
                      <Building className="text-purple-600 text-xl" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-600">Banks</p>
                      <p className="text-2xl font-bold text-slate-900" data-testid="bank-count">
                        {results.summary.bankCount}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Results Table */}
            <Card>
              <CardContent className="p-0">
                <div className="px-6 py-4 border-b border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4 sm:mb-0">Reconciliation Results</h3>
                    <div className="flex items-center space-x-4">
                      {/* Filter Tabs */}
                      <div className="flex bg-slate-100 rounded-lg p-1">
                        <Button
                          variant={filter === 'all' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setFilter('all')}
                          data-testid="filter-all"
                        >
                          All
                        </Button>
                        <Button
                          variant={filter === 'matched' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setFilter('matched')}
                          data-testid="filter-matched"
                        >
                          Matched
                        </Button>
                        <Button
                          variant={filter === 'unmatched' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setFilter('unmatched')}
                          data-testid="filter-unmatched"
                        >
                          Unmatched
                        </Button>
                      </div>
                      
                      <Button onClick={downloadCSV} data-testid="download-csv">
                        <Download className="mr-2 h-4 w-4" />
                        Download CSV
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Description
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Bank
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                          Match Group
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200" data-testid="transaction-table">
                      {filteredTransactions.map((transaction) => (
                        <tr key={transaction.id} className="hover:bg-slate-50 transition-colors duration-200">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <Badge 
                              variant={transaction.isMatched ? "default" : "secondary"}
                              className={transaction.isMatched ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
                            >
                              {transaction.isMatched ? (
                                <>
                                  <CheckCircle className="mr-1 h-3 w-3" />
                                  Matched
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="mr-1 h-3 w-3" />
                                  Unmatched
                                </>
                              )}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                            {transaction.transactionDate}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-900">
                            {transaction.description}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <span className={transaction.amount.startsWith('+') ? 'text-green-600' : 'text-red-600'}>
                              {transaction.amount}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                            {transaction.bank}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                            {transaction.matchGroup || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-sm text-slate-500">
            <p>&copy; 2025 Bank Statement Reconciliation Agent. Secure AI-powered financial data processing.</p>
            <p className="mt-2">
              <span className="mr-1">🛡️</span>
              Your data is processed temporarily and never permanently stored.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
