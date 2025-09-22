import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  TimeScale,
} from 'chart.js';
import { Line, Bar, Doughnut, Pie } from 'react-chartjs-2';
import 'chartjs-adapter-date-fns';
import { format, subDays, parseISO } from 'date-fns';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  TimeScale
);

const AnalyticsDashboard = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState({
    start_date: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    end_date: format(new Date(), 'yyyy-MM-dd')
  });

  // State for analytics data
  const [overviewData, setOverviewData] = useState(null);
  const [attendanceTrends, setAttendanceTrends] = useState(null);
  const [punctualityData, setPunctualityData] = useState(null);
  const [checkpointUsage, setCheckpointUsage] = useState(null);
  const [realTimeData, setRealTimeData] = useState(null);

  // Fetch analytics data
  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.push('/admin/login');
        return;
      }

      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      const params = new URLSearchParams(dateRange);

      // Fetch all analytics data in parallel
      const [overviewRes, trendsRes, punctualityRes, checkpointRes, realTimeRes] = await Promise.all([
        fetch(`/api/analytics/overview?${params}`, { headers }),
        fetch(`/api/analytics/attendance-trends?${params}`, { headers }),
        fetch(`/api/analytics/punctuality?${params}`, { headers }),
        fetch(`/api/analytics/checkpoint-usage?${params}`, { headers }),
        fetch(`/api/analytics/real-time`, { headers })
      ]);

      // Check if all requests were successful
      if (!overviewRes.ok || !trendsRes.ok || !punctualityRes.ok || !checkpointRes.ok || !realTimeRes.ok) {
        throw new Error('Failed to fetch analytics data');
      }

      // Parse JSON responses
      const [overview, trends, punctuality, checkpoint, realTime] = await Promise.all([
        overviewRes.json(),
        trendsRes.json(),
        punctualityRes.json(),
        checkpointRes.json(),
        realTimeRes.json()
      ]);

      // Update state
      setOverviewData(overview.data);
      setAttendanceTrends(trends.data);
      setPunctualityData(punctuality.data);
      setCheckpointUsage(checkpoint.data);
      setRealTimeData(realTime.data);

    } catch (error) {
      console.error('Error fetching analytics:', error);
      setError(error.message);
      
      if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        router.push('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange]);

  // Chart configurations
  const attendanceTrendChart = {
    data: {
      labels: attendanceTrends?.trends?.map(t => format(parseISO(t.date), 'MMM dd')) || [],
      datasets: [
        {
          label: 'Unique Employees',
          data: attendanceTrends?.trends?.map(t => t.unique_employees) || [],
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          tension: 0.1
        },
        {
          label: 'Time Ins',
          data: attendanceTrends?.trends?.map(t => t.time_ins) || [],
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.2)',
          tension: 0.1
        },
        {
          label: 'Time Outs',
          data: attendanceTrends?.trends?.map(t => t.time_outs) || [],
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.2)',
          tension: 0.1
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'top',
        },
        title: {
          display: true,
          text: 'Daily Attendance Trends'
        },
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  };

  const punctualityChart = {
    data: {
      labels: punctualityData?.hourly_distribution?.map(h => `${h.hour}:00`) || [],
      datasets: [
        {
          label: 'Time Ins',
          data: punctualityData?.hourly_distribution?.map(h => h.time_ins) || [],
          backgroundColor: 'rgba(54, 162, 235, 0.8)',
        },
        {
          label: 'Time Outs',
          data: punctualityData?.hourly_distribution?.map(h => h.time_outs) || [],
          backgroundColor: 'rgba(255, 99, 132, 0.8)',
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'top',
        },
        title: {
          display: true,
          text: 'Hourly Distribution of Attendance'
        },
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  };

  const checkpointUsageChart = {
    data: {
      labels: checkpointUsage?.checkpoint_usage?.map(c => c.name) || [],
      datasets: [
        {
          data: checkpointUsage?.checkpoint_usage?.map(c => c.total_logs) || [],
          backgroundColor: [
            '#FF6384',
            '#36A2EB',
            '#FFCE56',
            '#4BC0C0',
            '#9966FF',
            '#FF9F40',
            '#FF6384',
            '#C9CBCF'
          ],
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'right',
        },
        title: {
          display: true,
          text: 'Checkpoint Usage Distribution'
        },
      }
    }
  };

  const realTimeStatusChart = {
    data: {
      labels: ['Present', 'Left', 'Absent'],
      datasets: [
        {
          data: [
            realTimeData?.summary?.present_today || 0,
            realTimeData?.summary?.left_today || 0,
            realTimeData?.summary?.absent_today || 0
          ],
          backgroundColor: ['#4CAF50', '#FF9800', '#F44336'],
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom',
        },
        title: {
          display: true,
          text: 'Today\'s Attendance Status'
        },
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            <h2 className="font-bold">Error Loading Analytics</h2>
            <p>{error}</p>
            <button 
              onClick={() => fetchAnalyticsData()}
              className="mt-2 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Analytics Dashboard - DICT Attendance Monitor</title>
        <meta name="description" content="Comprehensive attendance analytics and insights" />
      </Head>

      <div className="min-h-screen bg-gray-100">
        {/* Header */}
        <div className="bg-white shadow">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="py-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
                  <p className="mt-1 text-sm text-gray-600">
                    Comprehensive attendance insights and trends
                  </p>
                </div>
                
                {/* Date Range Selector */}
                <div className="flex items-center space-x-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Start Date</label>
                    <input
                      type="date"
                      value={dateRange.start_date}
                      onChange={(e) => setDateRange({...dateRange, start_date: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">End Date</label>
                    <input
                      type="date"
                      value={dateRange.end_date}
                      onChange={(e) => setDateRange({...dateRange, end_date: e.target.value})}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                    />
                  </div>
                  <button
                    onClick={() => router.push('/admin/dashboard')}
                    className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700"
                  >
                    Back to Dashboard
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                      <span className="text-white font-bold">👥</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Total Employees</dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {overviewData?.overview?.total_employees || 0}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                      <span className="text-white font-bold">📍</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Active Today</dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {overviewData?.active_today || 0}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                      <span className="text-white font-bold">⏰</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Pending Approvals</dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {overviewData?.overview?.pending_approvals || 0}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-red-500 rounded-md flex items-center justify-center">
                      <span className="text-white font-bold">⚡</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Late Arrivals</dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {overviewData?.punctuality?.late_arrivals || 0}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Attendance Trends */}
            <div className="bg-white p-6 rounded-lg shadow">
              <Line {...attendanceTrendChart} />
            </div>

            {/* Real-time Status */}
            <div className="bg-white p-6 rounded-lg shadow">
              <Doughnut {...realTimeStatusChart} />
            </div>

            {/* Hourly Distribution */}
            <div className="bg-white p-6 rounded-lg shadow">
              <Bar {...punctualityChart} />
            </div>

            {/* Checkpoint Usage */}
            <div className="bg-white p-6 rounded-lg shadow">
              <Pie {...checkpointUsageChart} />
            </div>
          </div>

          {/* Detailed Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Employee Punctuality Ranking */}
            <div className="bg-white shadow overflow-hidden rounded-lg">
              <div className="px-4 py-5 sm:px-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Employee Punctuality Ranking
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">
                  Top employees by punctuality score
                </p>
              </div>
              <div className="border-t border-gray-200">
                <div className="max-h-96 overflow-y-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Employee
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Score
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Late Arrivals
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {punctualityData?.employee_punctuality?.slice(0, 10).map((employee, index) => (
                        <tr key={employee.employee_id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {employee.employee_name || employee.employee_id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              employee.punctuality_score >= 90 ? 'bg-green-100 text-green-800' :
                              employee.punctuality_score >= 75 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {employee.punctuality_score}%
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {employee.late_arrivals}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Checkpoint Performance */}
            <div className="bg-white shadow overflow-hidden rounded-lg">
              <div className="px-4 py-5 sm:px-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Checkpoint Performance
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">
                  Usage statistics by checkpoint
                </p>
              </div>
              <div className="border-t border-gray-200">
                <div className="max-h-96 overflow-y-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Checkpoint
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Total Logs
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Efficiency
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {checkpointUsage?.checkpoint_usage?.map((checkpoint) => (
                        <tr key={checkpoint.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {checkpoint.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {checkpoint.total_logs}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              checkpoint.usage_efficiency >= 80 ? 'bg-green-100 text-green-800' :
                              checkpoint.usage_efficiency >= 60 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {checkpoint.usage_efficiency}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AnalyticsDashboard;